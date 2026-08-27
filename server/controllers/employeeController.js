const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const Employee = require("../models/Employee");
const User = require("../models/User");

// Email regex validator
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// Generate a random secure password
const generateSecurePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < 10; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

// @desc    Create a new employee + user record atomically
// @route   POST /api/employees
// @access  Private (Admin, HR)
const createEmployee = async (req, res) => {
  let createdUserId = null;
  try {
    let {
      employeeId,
      userId,
      name,
      email,
      password,
      role,
      phone,
      department,
      designation,
      joiningDate,
      salary,
      status,
    } = req.body;

    // 1. Employee ID handling / validation
    if (!employeeId || !employeeId.trim()) {
      // Auto-suggest next ID if empty
      const count = await Employee.countDocuments();
      employeeId = `EMP${String(count + 1).padStart(3, "0")}`;
    }

    employeeId = employeeId.trim().toUpperCase();

    // Check unique employeeId
    const existingEmployeeId = await Employee.findOne({ employeeId });
    if (existingEmployeeId) {
      return res.status(400).json({
        message: `Employee ID '${employeeId}' is already in use. Please choose another ID.`,
      });
    }

    let targetUserId = userId;
    let generatedPassword = null;

    // 2. User Account Creation / Linking
    if (!targetUserId) {
      if (!name || !name.trim()) {
        return res.status(400).json({
          message: "Employee full name is required",
        });
      }

      if (!email || !email.trim()) {
        return res.status(400).json({
          message: "Employee email is required",
        });
      }

      const trimmedEmail = email.toLowerCase().trim();

      if (!isValidEmail(trimmedEmail)) {
        return res.status(400).json({
          message: "Please enter a valid email address",
        });
      }

      // Check unique email across users
      const existingUser = await User.findOne({ email: trimmedEmail });
      if (existingUser) {
        return res.status(400).json({
          message: `User with email '${trimmedEmail}' already exists.`,
        });
      }

      // Generate secure password if none provided (min 8 chars)
      if (!password || password.length < 8) {
        generatedPassword = generateSecurePassword();
      } else {
        generatedPassword = password;
      }

      const hashedPassword = await bcrypt.hash(generatedPassword, 10);

      // Create User record
      const newUser = await User.create({
        name: name.trim(),
        email: trimmedEmail,
        password: hashedPassword,
        role: role || "employee",
      });

      createdUserId = newUser._id;
      targetUserId = newUser._id;
    } else {
      // Validate existing user
      const userExists = await User.findById(targetUserId);
      if (!userExists) {
        return res.status(404).json({
          message: "User not found with the provided User ID",
        });
      }
    }

    // Check if user already linked to another employee
    const existingUserLink = await Employee.findOne({ user: targetUserId });
    if (existingUserLink) {
      if (createdUserId) {
        await User.findByIdAndDelete(createdUserId); // Rollback
      }
      return res.status(400).json({
        message: "This user is already linked to an existing employee profile",
      });
    }

    // 3. Create Linked Employee Profile
    const employee = await Employee.create({
      employeeId,
      user: targetUserId,
      phone: phone ? phone.trim() : "",
      department: department ? department.trim() : "General",
      designation: designation ? designation.trim() : "Staff Member",
      joiningDate: joiningDate || new Date(),
      salary: salary ? Number(salary) : 0,
      status: status || "active",
    });

    const populatedEmployee = await Employee.findById(employee._id).populate(
      "user",
      "name email role"
    );

    res.status(201).json({
      message: "Employee onboarded successfully",
      employee: populatedEmployee,
      generatedPassword: generatedPassword || undefined, // Returned once to show to admin/HR
    });
  } catch (error) {
    // ATOMIC ROLLBACK: If employee profile creation fails, remove created user record
    if (createdUserId) {
      try {
        await User.findByIdAndDelete(createdUserId);
      } catch (rollbackErr) {
        console.error("Rollback failed:", rollbackErr);
      }
    }

    console.error("Create employee error:", error);
    res.status(500).json({
      message: error.message || "Server error while onboarding employee",
    });
  }
};

// @desc    Get all employees with search and filter
// @route   GET /api/employees
// @access  Private (Admin, HR)
const getAllEmployees = async (req, res) => {
  try {
    const { department, status, search } = req.query;

    let query = {};

    if (department) {
      query.department = new RegExp(department, "i");
    }

    if (status) {
      query.status = status;
    }

    let employees = await Employee.find(query)
      .populate("user", "name email role")
      .sort({ createdAt: -1 });

    // In-memory text search across employeeId, department, designation, and user name/email
    if (search) {
      const searchLower = search.toLowerCase();
      employees = employees.filter((emp) => {
        const nameMatch = emp.user?.name?.toLowerCase().includes(searchLower);
        const emailMatch = emp.user?.email?.toLowerCase().includes(searchLower);
        const idMatch = emp.employeeId?.toLowerCase().includes(searchLower);
        const deptMatch = emp.department?.toLowerCase().includes(searchLower);
        const desigMatch = emp.designation?.toLowerCase().includes(searchLower);

        return nameMatch || emailMatch || idMatch || deptMatch || desigMatch;
      });
    }

    res.status(200).json({
      count: employees.length,
      employees,
    });
  } catch (error) {
    console.error("Get all employees error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Get current employee's own profile
// @route   GET /api/employees/profile/me
// @access  Private (Logged in user)
const getMyProfile = async (req, res) => {
  try {
    const employee = await Employee.findOne({ user: req.user._id }).populate(
      "user",
      "name email role"
    );

    if (!employee) {
      return res.status(404).json({
        message: "No employee profile found for current user",
      });
    }

    res.status(200).json({
      employee,
    });
  } catch (error) {
    console.error("Get my profile error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Get employee by ID
// @route   GET /api/employees/:id
// @access  Private (Admin, HR, or Owner)
const getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id).populate(
      "user",
      "name email role"
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    // Allow Admin, HR, or the employee himself
    const isOwner = employee.user && employee.user._id.toString() === req.user._id.toString();
    const isAdminOrHR = ["admin", "hr"].includes(req.user.role);

    if (!isOwner && !isAdminOrHR) {
      return res.status(403).json({
        message: "Access denied. You can only view your own profile",
      });
    }

    res.status(200).json({
      employee,
    });
  } catch (error) {
    console.error("Get employee by id error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private (Admin, HR)
const updateEmployee = async (req, res) => {
  try {
    const { name, phone, department, designation, joiningDate, salary, status } = req.body;

    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    if (phone !== undefined) employee.phone = phone;
    if (department !== undefined) employee.department = department;
    if (designation !== undefined) employee.designation = designation;
    if (joiningDate !== undefined) employee.joiningDate = joiningDate;
    if (salary !== undefined) employee.salary = Number(salary);
    if (status !== undefined) employee.status = status;

    await employee.save();

    // Optionally update user name
    if (name && employee.user) {
      await User.findByIdAndUpdate(employee.user, { name });
    }

    const updatedEmployee = await Employee.findById(employee._id).populate(
      "user",
      "name email role"
    );

    res.status(200).json({
      message: "Employee updated successfully",
      employee: updatedEmployee,
    });
  } catch (error) {
    console.error("Update employee error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Delete employee + linked user account atomically
// @route   DELETE /api/employees/:id
// @access  Private (Admin only)
const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    const linkedUserId = employee.user;

    // Delete employee profile
    await Employee.findByIdAndDelete(req.params.id);

    // Delete linked user login record if it exists
    if (linkedUserId) {
      await User.findByIdAndDelete(linkedUserId);
    }

    res.status(200).json({
      message: "Employee and linked user login account deleted successfully",
    });
  } catch (error) {
    console.error("Delete employee error:", error);
    res.status(500).json({
      message: "Server error while deleting employee",
    });
  }
};

module.exports = {
  createEmployee,
  getAllEmployees,
  getMyProfile,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};
