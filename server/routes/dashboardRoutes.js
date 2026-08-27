const express = require("express");
const { getDashboardStats } = require("../controllers/dashboardController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/stats", authorize("admin", "hr"), getDashboardStats);

module.exports = router;
