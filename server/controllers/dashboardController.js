const Employee = require("../models/Employee");
const Department = require("../models/Department");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");

// @desc    Get Admin / HR Dashboard Summary Statistics
// @route   GET /api/dashboard/stats
// @access  Private (Admin, HR)
const getDashboardStats = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const currentMonth = new Date().toLocaleString("en-US", { month: "long" });
    const currentYear = new Date().getFullYear();

    // Parallel metrics calculation
    const [
      totalEmployees,
      activeEmployees,
      totalDepartments,
      todayAttendanceCount,
      pendingLeavesCount,
      payrollAgg,
      recentLeaves,
      recentEmployees,
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: "active" }),
      Department.countDocuments({ status: "active" }),
      Attendance.countDocuments({
        date: { $gte: startOfDay, $lte: endOfDay },
        status: "Present",
      }),
      Leave.countDocuments({ status: "Pending" }),
      Payroll.aggregate([
        { $match: { month: currentMonth, year: currentYear } },
        {
          $group: {
            _id: null,
            totalCost: { $sum: "$netSalary" },
            paidCount: { $sum: { $cond: [{ $eq: ["$status", "Paid"] }, 1, 0] } },
            pendingCount: { $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] } },
          },
        },
      ]),
      Leave.find({ status: "Pending" })
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5),
      Employee.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const totalMonthlyPayrollCost = payrollAgg[0]?.totalCost || 0;
    const paidPayrollCount = payrollAgg[0]?.paidCount || 0;
    const pendingPayrollCount = payrollAgg[0]?.pendingCount || 0;

    res.status(200).json({
      metrics: {
        totalEmployees,
        activeEmployees,
        totalDepartments,
        todayPresent: todayAttendanceCount,
        pendingLeaves: pendingLeavesCount,
        totalMonthlyPayrollCost,
        currentPayrollMonth: `${currentMonth} ${currentYear}`,
        paidPayrollCount,
        pendingPayrollCount,
      },
      recentLeaves,
      recentEmployees,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  getDashboardStats,
};
