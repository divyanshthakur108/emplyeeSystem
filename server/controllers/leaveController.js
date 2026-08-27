const Leave = require("../models/Leave");

// @desc    Apply for leave
// @route   POST /api/leaves
// @access  Private (Logged-in users)
const applyLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        message: "Please provide leaveType, startDate, endDate, and reason",
      });
    }

    if (new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({
        message: "Start date cannot be after end date",
      });
    }

    const leave = await Leave.create({
      user: req.user._id,
      leaveType,
      startDate,
      endDate,
      reason,
      status: "Pending",
    });

    const populatedLeave = await Leave.findById(leave._id).populate(
      "user",
      "name email role"
    );

    res.status(201).json({
      message: "Leave application submitted successfully",
      leave: populatedLeave,
    });
  } catch (error) {
    console.error("Apply leave error:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get logged in user's leaves
// @route   GET /api/leaves/my
// @access  Private (Logged-in users)
const getMyLeaves = async (req, res) => {
  try {
    const leaves = await Leave.find({ user: req.user._id })
      .populate("user", "name email role")
      .populate("approvedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: leaves.length,
      leaves,
    });
  } catch (error) {
    console.error("Get my leaves error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Get all leave requests across the company
// @route   GET /api/leaves
// @access  Private (Admin, HR)
const getAllLeaves = async (req, res) => {
  try {
    const { status, leaveType } = req.query;
    let query = {};

    if (status) {
      query.status = status;
    }

    if (leaveType) {
      query.leaveType = leaveType;
    }

    const leaves = await Leave.find(query)
      .populate("user", "name email role")
      .populate("approvedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: leaves.length,
      leaves,
    });
  } catch (error) {
    console.error("Get all leaves error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Approve or Reject leave
// @route   PUT /api/leaves/:id/status
// @access  Private (Admin, HR)
const updateLeaveStatus = async (req, res) => {
  try {
    const { status, adminRemarks } = req.body;

    if (!status || !["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be either 'Approved' or 'Rejected'",
      });
    }

    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({
        message: "Leave application not found",
      });
    }

    leave.status = status;
    leave.approvedBy = req.user._id;
    if (adminRemarks !== undefined) {
      leave.adminRemarks = adminRemarks;
    }

    await leave.save();

    const updatedLeave = await Leave.findById(leave._id)
      .populate("user", "name email role")
      .populate("approvedBy", "name email");

    res.status(200).json({
      message: `Leave application ${status.toLowerCase()} successfully`,
      leave: updatedLeave,
    });
  } catch (error) {
    console.error("Update leave status error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Cancel / Delete leave application
// @route   DELETE /api/leaves/:id
// @access  Private (Logged in user for own Pending leave, or Admin)
const deleteLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({
        message: "Leave application not found",
      });
    }

    const isOwner = leave.user.toString() === req.user._id.toString();
    const isAdminOrHR = ["admin", "hr"].includes(req.user.role);

    if (!isOwner && !isAdminOrHR) {
      return res.status(403).json({
        message: "Access denied. You can only delete your own leave requests",
      });
    }

    if (isOwner && !isAdminOrHR && leave.status !== "Pending") {
      return res.status(400).json({
        message: "You can only delete leave requests that are still Pending",
      });
    }

    await Leave.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Leave application cancelled successfully",
    });
  } catch (error) {
    console.error("Delete leave error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Bulk Delete leave applications
// @route   POST /api/leaves/bulk-delete
// @access  Private (Admin, HR or Owner)
const deleteBulkLeaves = async (req, res) => {
  try {
    const { leaveIds } = req.body;

    if (!Array.isArray(leaveIds) || leaveIds.length === 0) {
      return res.status(400).json({
        message: "Please provide an array of leaveIds to delete",
      });
    }

    const isAdminOrHR = ["admin", "hr"].includes(req.user.role);

    let query = { _id: { $in: leaveIds } };
    if (!isAdminOrHR) {
      query.user = req.user._id;
      query.status = "Pending";
    }

    const result = await Leave.deleteMany(query);

    res.status(200).json({
      message: `Successfully deleted ${result.deletedCount} leave application(s)`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Bulk delete leave error:", error);
    res.status(500).json({
      message: "Server error during bulk delete",
      error: error.message,
    });
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  updateLeaveStatus,
  deleteLeave,
  deleteBulkLeaves,
};
