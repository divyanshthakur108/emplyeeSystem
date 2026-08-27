const Payroll = require("../models/Payroll");
const Employee = require("../models/Employee");

// Helper to compute net salary
const computeNetSalary = (basic, allowances = {}, deductions = {}) => {
  const basicSalary = Number(basic) || 0;
  const hra = Number(allowances.hra) || 0;
  const da = Number(allowances.da) || 0;
  const otherAllowances = Number(allowances.other) || 0;

  const tax = Number(deductions.tax) || 0;
  const pf = Number(deductions.pf) || 0;
  const otherDeductions = Number(deductions.other) || 0;

  const totalEarnings = basicSalary + hra + da + otherAllowances;
  const totalDeductions = tax + pf + otherDeductions;

  return Math.max(0, totalEarnings - totalDeductions);
};

// @desc    Generate payroll for a single employee
// @route   POST /api/payroll/generate
// @access  Private (Admin, HR)
const generatePayroll = async (req, res) => {
  try {
    const { employeeId, month, year, allowances = {}, deductions = {}, basicSalary } = req.body;

    // Find employee by _id or employeeId code
    let employee = null;
    if (employeeId.match(/^[0-9a-fA-F]{24}$/)) {
      employee = await Employee.findById(employeeId).populate("user", "name email");
    }
    if (!employee) {
      employee = await Employee.findOne({ employeeId }).populate("user", "name email");
    }

    if (!employee) {
      return res.status(404).json({
        message: `Employee not found with ID '${employeeId}'`,
      });
    }

    // Check if payroll record already exists for this employee/month/year
    const existing = await Payroll.findOne({
      employee: employee._id,
      month,
      year: Number(year),
    });

    if (existing) {
      return res.status(409).json({
        message: `Payroll for ${employee.user?.name || employee.employeeId} for ${month} ${year} has already been generated.`,
      });
    }

    // Basic salary defaults to employee profile salary
    const base = basicSalary !== undefined && basicSalary !== null ? Number(basicSalary) : employee.salary || 0;

    // Calculate net salary strictly server-side
    const netSalary = computeNetSalary(base, allowances, deductions);

    const payroll = await Payroll.create({
      employee: employee._id,
      month,
      year: Number(year),
      basicSalary: base,
      allowances: {
        hra: Number(allowances.hra) || 0,
        da: Number(allowances.da) || 0,
        other: Number(allowances.other) || 0,
      },
      deductions: {
        tax: Number(deductions.tax) || 0,
        pf: Number(deductions.pf) || 0,
        other: Number(deductions.other) || 0,
      },
      netSalary,
      status: "Pending",
      generatedBy: req.user._id,
    });

    const populated = await Payroll.findById(payroll._id)
      .populate({
        path: "employee",
        populate: { path: "user", select: "name email role" },
      })
      .populate("generatedBy", "name email");

    res.status(201).json({
      message: `Payroll generated successfully for ${employee.user?.name || employee.employeeId}`,
      payroll: populated,
    });
  } catch (error) {
    console.error("Generate payroll error:", error);
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A payroll record already exists for this employee in the specified month and year.",
      });
    }
    res.status(500).json({
      message: error.message || "Server error while generating payroll",
    });
  }
};

// @desc    Generate bulk payroll for ALL active employees
// @route   POST /api/payroll/generate-bulk
// @access  Private (Admin, HR)
const generateBulkPayroll = async (req, res) => {
  try {
    const { month, year, defaultAllowances = {}, defaultDeductions = {} } = req.body;

    const employees = await Employee.find({ status: "active" }).populate("user", "name email");

    if (employees.length === 0) {
      return res.status(400).json({
        message: "No active employees found to generate payroll for.",
      });
    }

    let createdCount = 0;
    let skippedCount = 0;
    const skippedDetails = [];
    const createdRecords = [];

    for (const emp of employees) {
      // Check if already exists
      const existing = await Payroll.findOne({
        employee: emp._id,
        month,
        year: Number(year),
      });

      if (existing) {
        skippedCount++;
        skippedDetails.push({
          employeeId: emp.employeeId,
          name: emp.user?.name || "Unknown",
          reason: "Payroll already exists for this period",
        });
        continue;
      }

      const base = emp.salary || 0;
      const netSalary = computeNetSalary(base, defaultAllowances, defaultDeductions);

      const payroll = await Payroll.create({
        employee: emp._id,
        month,
        year: Number(year),
        basicSalary: base,
        allowances: {
          hra: Number(defaultAllowances.hra) || 0,
          da: Number(defaultAllowances.da) || 0,
          other: Number(defaultAllowances.other) || 0,
        },
        deductions: {
          tax: Number(defaultDeductions.tax) || 0,
          pf: Number(defaultDeductions.pf) || 0,
          other: Number(defaultDeductions.other) || 0,
        },
        netSalary,
        status: "Pending",
        generatedBy: req.user._id,
      });

      createdCount++;
      createdRecords.push(payroll);
    }

    res.status(200).json({
      message: `Bulk payroll completed: ${createdCount} generated, ${skippedCount} skipped.`,
      summary: {
        totalEligible: employees.length,
        createdCount,
        skippedCount,
        skippedDetails,
      },
    });
  } catch (error) {
    console.error("Bulk payroll error:", error);
    res.status(500).json({
      message: "Server error while processing bulk payroll",
      error: error.message,
    });
  }
};

// @desc    Get current employee's own payroll records
// @route   GET /api/payroll/my
// @access  Private (Logged-in Employee)
const getMyPayroll = async (req, res) => {
  try {
    const employee = await Employee.findOne({ user: req.user._id });

    if (!employee) {
      return res.status(200).json({
        count: 0,
        payroll: [],
      });
    }

    const records = await Payroll.find({ employee: employee._id })
      .populate({
        path: "employee",
        populate: { path: "user", select: "name email role" },
      })
      .sort({ year: -1, createdAt: -1 });

    res.status(200).json({
      count: records.length,
      payroll: records,
    });
  } catch (error) {
    console.error("Get my payroll error:", error);
    res.status(500).json({
      message: "Server error while fetching your payroll",
    });
  }
};

// @desc    Get all payroll records with filters and search
// @route   GET /api/payroll
// @access  Private (Admin, HR)
const getAllPayroll = async (req, res) => {
  try {
    const { month, year, status, department, search } = req.query;

    let query = {};

    if (month) query.month = month;
    if (year) query.year = Number(year);
    if (status) query.status = status;

    let records = await Payroll.find(query)
      .populate({
        path: "employee",
        populate: { path: "user", select: "name email role" },
      })
      .populate("generatedBy", "name email")
      .sort({ year: -1, createdAt: -1 });

    // Filter by department or employee search text in-memory
    if (department) {
      records = records.filter(
        (r) =>
          r.employee?.department &&
          r.employee.department.toLowerCase() === department.toLowerCase()
      );
    }

    if (search) {
      const s = search.toLowerCase();
      records = records.filter((r) => {
        const empName = r.employee?.user?.name?.toLowerCase() || "";
        const empEmail = r.employee?.user?.email?.toLowerCase() || "";
        const empId = r.employee?.employeeId?.toLowerCase() || "";
        const dept = r.employee?.department?.toLowerCase() || "";
        return empName.includes(s) || empEmail.includes(s) || empId.includes(s) || dept.includes(s);
      });
    }

    res.status(200).json({
      count: records.length,
      payroll: records,
    });
  } catch (error) {
    console.error("Get all payroll error:", error);
    res.status(500).json({
      message: "Server error while fetching payroll records",
    });
  }
};

// @desc    Get payroll record by ID (with RBAC ownership check)
// @route   GET /api/payroll/:id
// @access  Private (Admin, HR, or Owner)
const getPayrollById = async (req, res) => {
  try {
    const record = await Payroll.findById(req.params.id)
      .populate({
        path: "employee",
        populate: { path: "user", select: "name email role" },
      })
      .populate("generatedBy", "name email");

    if (!record) {
      return res.status(404).json({
        message: "Payroll record not found",
      });
    }

    // Role check: Admin/HR can view any; Employee can only view their own
    const isAdminOrHR = ["admin", "hr"].includes(req.user.role);
    const isOwner =
      record.employee?.user &&
      record.employee.user._id.toString() === req.user._id.toString();

    if (!isAdminOrHR && !isOwner) {
      return res.status(403).json({
        message: "Forbidden: You are not authorized to view this payroll record",
      });
    }

    res.status(200).json({
      payroll: record,
    });
  } catch (error) {
    console.error("Get payroll by ID error:", error);
    res.status(500).json({
      message: "Server error while fetching payroll details",
    });
  }
};

// @desc    Mark payroll as Paid
// @route   PUT /api/payroll/:id/pay
// @access  Private (Admin only)
const markAsPaid = async (req, res) => {
  try {
    const record = await Payroll.findById(req.params.id).populate({
      path: "employee",
      populate: { path: "user", select: "name email" },
    });

    if (!record) {
      return res.status(404).json({
        message: "Payroll record not found",
      });
    }

    if (record.status === "Paid") {
      return res.status(400).json({
        message: "This payroll record is already marked as Paid",
      });
    }

    record.status = "Paid";
    record.paidOn = new Date();
    await record.save();

    res.status(200).json({
      message: `Payroll for ${record.employee?.user?.name || "Employee"} marked as Paid on ${record.paidOn.toLocaleDateString()}`,
      payroll: record,
    });
  } catch (error) {
    console.error("Mark as paid error:", error);
    res.status(500).json({
      message: "Server error while updating payment status",
    });
  }
};

// @desc    Update pending payroll (allowances, deductions, basic salary)
// @route   PUT /api/payroll/:id
// @access  Private (Admin, HR)
const updatePayroll = async (req, res) => {
  try {
    const { basicSalary, allowances, deductions } = req.body;

    const record = await Payroll.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        message: "Payroll record not found",
      });
    }

    // Locked once marked as Paid
    if (record.status === "Paid") {
      return res.status(400).json({
        message: "Locked: Cannot modify a payroll record that has already been marked as Paid.",
      });
    }

    if (basicSalary !== undefined) record.basicSalary = Number(basicSalary);

    if (allowances) {
      if (allowances.hra !== undefined) record.allowances.hra = Number(allowances.hra);
      if (allowances.da !== undefined) record.allowances.da = Number(allowances.da);
      if (allowances.other !== undefined) record.allowances.other = Number(allowances.other);
    }

    if (deductions) {
      if (deductions.tax !== undefined) record.deductions.tax = Number(deductions.tax);
      if (deductions.pf !== undefined) record.deductions.pf = Number(deductions.pf);
      if (deductions.other !== undefined) record.deductions.other = Number(deductions.other);
    }

    // Recalculate net salary server-side
    record.netSalary = computeNetSalary(record.basicSalary, record.allowances, record.deductions);

    await record.save();

    const updated = await Payroll.findById(record._id)
      .populate({
        path: "employee",
        populate: { path: "user", select: "name email role" },
      })
      .populate("generatedBy", "name email");

    res.status(200).json({
      message: "Payroll record updated successfully",
      payroll: updated,
    });
  } catch (error) {
    console.error("Update payroll error:", error);
    res.status(500).json({
      message: "Server error while updating payroll record",
    });
  }
};

// @desc    Delete pending payroll
// @route   DELETE /api/payroll/:id
// @access  Private (Admin only)
const deletePayroll = async (req, res) => {
  try {
    const record = await Payroll.findById(req.params.id);

    if (!record) {
      return res.status(404).json({
        message: "Payroll record not found",
      });
    }

    if (record.status === "Paid") {
      return res.status(400).json({
        message: "Locked: Cannot delete a payroll record that has already been marked as Paid.",
      });
    }

    await Payroll.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Payroll record deleted successfully",
    });
  } catch (error) {
    console.error("Delete payroll error:", error);
    res.status(500).json({
      message: "Server error while deleting payroll",
    });
  }
};

module.exports = {
  generatePayroll,
  generateBulkPayroll,
  getMyPayroll,
  getAllPayroll,
  getPayrollById,
  markAsPaid,
  updatePayroll,
  deletePayroll,
};
