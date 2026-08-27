const express = require("express");
const {
  createEmployee,
  getAllEmployees,
  getMyProfile,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
} = require("../controllers/employeeController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// All employee routes require authentication
router.use(protect);

// Current employee profile
router.get("/profile/me", getMyProfile);

// List & Create (Admin & HR)
router
  .route("/")
  .get(authorize("admin", "hr"), getAllEmployees)
  .post(authorize("admin", "hr"), createEmployee);

// Details, Update (Admin & HR), Delete (Admin only)
router
  .route("/:id")
  .get(getEmployeeById)
  .put(authorize("admin", "hr"), updateEmployee)
  .delete(authorize("admin"), deleteEmployee);

module.exports = router;
