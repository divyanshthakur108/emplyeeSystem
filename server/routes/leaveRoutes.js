const express = require("express");
const {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  updateLeaveStatus,
  deleteLeave,
  deleteBulkLeaves,
} = require("../controllers/leaveController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Require login for all leave routes
router.use(protect);

// Bulk delete leaves
router.post("/bulk-delete", deleteBulkLeaves);

// Employee applies for leave & views own leaves
router.post("/", applyLeave);
router.get("/my", getMyLeaves);

// Admin & HR view all leaves
router.get("/", authorize("admin", "hr"), getAllLeaves);

// Admin & HR approve/reject leave
router.put("/:id/status", authorize("admin", "hr"), updateLeaveStatus);

// Cancel / Delete leave
router.delete("/:id", deleteLeave);

module.exports = router;
