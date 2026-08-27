const express = require("express");
const {
  checkIn,
  checkOut,
  getTodayAttendance,
  getMyAttendance,
  getAllAttendance,
  triggerProcessAbsents,
} = require("../controllers/attendanceController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Require login for all attendance routes
router.use(protect);

// Check in
router.post("/check-in", checkIn);

// Check out
router.post("/check-out", checkOut);

// Get today's attendance
router.get("/today", getTodayAttendance);

// Get my attendance history
router.get("/my", getMyAttendance);

// Admin/HR: View all attendance records across the organization
router.get("/", authorize("admin", "hr"), getAllAttendance);

// Admin only: Trigger absent marker job
router.post("/process-absents", authorize("admin"), triggerProcessAbsents);

module.exports = router;
