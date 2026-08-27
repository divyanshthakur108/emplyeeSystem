const Department = require("../models/Department");
const Employee = require("../models/Employee");

// @desc    Create a new department
// @route   POST /api/departments
// @access  Private (Admin only)
const createDepartment = async (req, res) => {
  try {
    const { departmentName, departmentCode, description, headOfDepartment } = req.body;

    if (!departmentName || !departmentCode) {
      return res.status(400).json({
        message: "Department name and code are required",
      });
    }

    // Check existing name or code
    const existingDept = await Department.findOne({
      $or: [
        { departmentName: new RegExp(`^${departmentName}$`, "i") },
        { departmentCode: departmentCode.toUpperCase() },
      ],
    });

    if (existingDept) {
      return res.status(400).json({
        message: "A department with this name or code already exists",
      });
    }

    const department = await Department.create({
      departmentName: departmentName.trim(),
      departmentCode: departmentCode.toUpperCase().trim(),
      description: description ? description.trim() : "",
      headOfDepartment: headOfDepartment || null,
    });

    res.status(201).json({
      message: "Department created successfully",
      department,
    });
  } catch (error) {
    console.error("Create department error:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get all departments (with employee counts)
// @route   GET /api/departments
// @access  Private (Logged-in users)
const getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.find()
      .populate({
        path: "headOfDepartment",
        populate: { path: "user", select: "name email" },
      })
      .sort({ departmentName: 1 });

    // Aggregate employee counts per department
    const departmentsWithCounts = await Promise.all(
      departments.map(async (dept) => {
        const employeeCount = await Employee.countDocuments({
          department: new RegExp(`^${dept.departmentName}$`, "i"),
          status: "active",
        });

        return {
          ...dept.toObject(),
          totalEmployees: employeeCount,
        };
      })
    );

    res.status(200).json({
      count: departmentsWithCounts.length,
      departments: departmentsWithCounts,
    });
  } catch (error) {
    console.error("Get all departments error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Get department by ID (including all employees in this department)
// @route   GET /api/departments/:id
// @access  Private (Logged-in users)
const getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id).populate({
      path: "headOfDepartment",
      populate: { path: "user", select: "name email" },
    });

    if (!department) {
      return res.status(404).json({
        message: "Department not found",
      });
    }

    const employees = await Employee.find({
      department: new RegExp(`^${department.departmentName}$`, "i"),
    }).populate("user", "name email role");

    res.status(200).json({
      department,
      employees,
    });
  } catch (error) {
    console.error("Get department by id error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Update department
// @route   PUT /api/departments/:id
// @access  Private (Admin, HR)
const updateDepartment = async (req, res) => {
  try {
    const { departmentName, departmentCode, description, headOfDepartment, status } = req.body;

    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        message: "Department not found",
      });
    }

    const oldName = department.departmentName;

    if (departmentName) department.departmentName = departmentName.trim();
    if (departmentCode) department.departmentCode = departmentCode.toUpperCase().trim();
    if (description !== undefined) department.description = description ? description.trim() : "";
    if (headOfDepartment !== undefined) department.headOfDepartment = headOfDepartment || null;
    if (status !== undefined) department.status = status;

    await department.save();

    // If department name was renamed, sync active employee profiles
    if (departmentName && departmentName !== oldName) {
      await Employee.updateMany(
        { department: new RegExp(`^${oldName}$`, "i") },
        { department: departmentName.trim() }
      );
    }

    res.status(200).json({
      message: "Department updated successfully",
      department,
    });
  } catch (error) {
    console.error("Update department error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Reassign all employees from one department to another
// @route   PUT /api/departments/:id/reassign
// @access  Private (Admin, HR)
const reassignDepartmentEmployees = async (req, res) => {
  try {
    const { targetDepartmentName } = req.body;
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        message: "Source department not found",
      });
    }

    if (!targetDepartmentName) {
      return res.status(400).json({
        message: "Target department name is required",
      });
    }

    const updateResult = await Employee.updateMany(
      { department: new RegExp(`^${department.departmentName}$`, "i") },
      { department: targetDepartmentName.trim() }
    );

    res.status(200).json({
      message: `Successfully reassigned ${updateResult.modifiedCount} employee(s) to '${targetDepartmentName}'`,
      reassignedCount: updateResult.modifiedCount,
    });
  } catch (error) {
    console.error("Reassign error:", error);
    res.status(500).json({
      message: "Server error during reassignment",
    });
  }
};

// @desc    Delete department
// @route   DELETE /api/departments/:id
// @access  Private (Admin only)
const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        message: "Department not found",
      });
    }

    // Check if there are active employees in this department
    const employeeCount = await Employee.countDocuments({
      department: new RegExp(`^${department.departmentName}$`, "i"),
    });

    if (employeeCount > 0) {
      return res.status(400).json({
        message: `Cannot delete department '${department.departmentName}'. There are ${employeeCount} employee(s) assigned to this department. Please reassign them first.`,
        employeeCount,
        blocked: true,
      });
    }

    await Department.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: `Department '${department.departmentName}' deleted successfully`,
    });
  } catch (error) {
    console.error("Delete department error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

module.exports = {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  reassignDepartmentEmployees,
  deleteDepartment,
};
