const Attendance = require("../models/Attendance");
const { markDailyAbsents } = require("../services/attendanceCron");

// Helper to determine if a check-in time is late
const calculateCheckInStatus = (checkInTime) => {
  const lateThresholdStr = process.env.LATE_THRESHOLD || "09:30";
  const [threshHour, threshMinute] = lateThresholdStr.split(":").map(Number);

  const thresholdDate = new Date(checkInTime);
  thresholdDate.setHours(threshHour || 9, threshMinute || 30, 0, 0);

  return checkInTime > thresholdDate ? "Late" : "Present";
};

// @desc    Check In today
// @route   POST /api/attendance/check-in
// @access  Private (Logged-in users)
const checkIn = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    // Check if attendance already exists today
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const existingAttendance = await Attendance.findOne({
      user: userId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    });

    if (existingAttendance) {
      return res.status(400).json({
        message: "You have already checked in today",
        attendance: existingAttendance,
      });
    }

    // Determine status (Late vs Present based on LATE_THRESHOLD)
    const status = calculateCheckInStatus(now);

    // Create attendance
    const attendance = await Attendance.create({
      user: userId,
      date: now,
      checkIn: now,
      status,
    });

    const populated = await Attendance.findById(attendance._id).populate("user", "name email role");

    res.status(201).json({
      message: status === "Late" ? "Checked in (Marked as Late)" : "Check-in successful (Marked as Present)",
      attendance: populated,
    });
  } catch (error) {
    console.error("Check-in error:", error);
    res.status(500).json({
      message: "Server error during check-in",
      error: error.message,
    });
  }
};

// @desc    Check Out today
// @route   POST /api/attendance/check-out
// @access  Private (Logged-in users)
const checkOut = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const attendance = await Attendance.findOne({
      user: userId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    });

    if (!attendance) {
      return res.status(404).json({
        message: "Please check in first before checking out",
      });
    }

    if (attendance.checkOut) {
      return res.status(400).json({
        message: "You have already checked out today",
        attendance,
      });
    }

    attendance.checkOut = now;

    // Calculate total hours worked: If < 4 hours, override status to "Half Day"
    if (attendance.checkIn) {
      const hoursWorked = (now.getTime() - new Date(attendance.checkIn).getTime()) / (1000 * 60 * 60);
      if (hoursWorked < 4) {
        attendance.status = "Half Day";
      }
    }

    await attendance.save();

    const populated = await Attendance.findById(attendance._id).populate("user", "name email role");

    res.status(200).json({
      message:
        attendance.status === "Half Day"
          ? "Check-out successful (Worked less than 4 hours - Marked as Half Day)"
          : "Check-out successful",
      attendance: populated,
    });
  } catch (error) {
    console.error("Check-out error:", error);
    res.status(500).json({
      message: "Server error during check-out",
      error: error.message,
    });
  }
};

// @desc    Get Today's Attendance status for logged in user
// @route   GET /api/attendance/today
// @access  Private (Logged-in users)
const getTodayAttendance = async (req, res) => {
  try {
    const userId = req.user._id;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const attendance = await Attendance.findOne({
      user: userId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    }).populate("user", "name email role");

    res.status(200).json({
      attendance: attendance || null,
      isCheckedIn: !!attendance,
      isCheckedOut: !!(attendance && attendance.checkOut),
    });
  } catch (error) {
    console.error("Get today attendance error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Get logged in user's attendance history
// @route   GET /api/attendance/my
// @access  Private (Logged-in users)
const getMyAttendance = async (req, res) => {
  try {
    const userId = req.user._id;

    const attendance = await Attendance.find({
      user: userId,
    })
      .sort({ date: -1 })
      .populate("user", "name email role");

    res.status(200).json({
      count: attendance.length,
      attendance,
    });
  } catch (error) {
    console.error("Get my attendance error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Get all employees attendance (Admin & HR)
// @route   GET /api/attendance
// @access  Private (Admin, HR)
const getAllAttendance = async (req, res) => {
  try {
    const { date, status } = req.query;
    let query = {};

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      query.date = { $gte: startOfDay, $lte: endOfDay };
    }

    if (status) {
      query.status = status;
    }

    const attendance = await Attendance.find(query)
      .sort({ date: -1 })
      .populate("user", "name email role");

    res.status(200).json({
      count: attendance.length,
      attendance,
    });
  } catch (error) {
    console.error("Get all attendance error:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
};

// @desc    Manually trigger absent marking for today or specific date (Admin only)
// @route   POST /api/attendance/process-absents
// @access  Private (Admin only)
const triggerProcessAbsents = async (req, res) => {
  try {
    const targetDate = req.body?.date ? new Date(req.body.date) : new Date();
    const result = await markDailyAbsents(targetDate);

    res.status(200).json({
      message: "Daily attendance absent processing completed",
      result,
    });
  } catch (error) {
    console.error("Trigger process absents error:", error);
    res.status(500).json({
      message: "Failed to process absents",
      error: error.message,
    });
  }
};

module.exports = {
  checkIn,
  checkOut,
  getTodayAttendance,
  getMyAttendance,
  getAllAttendance,
  triggerProcessAbsents,
};