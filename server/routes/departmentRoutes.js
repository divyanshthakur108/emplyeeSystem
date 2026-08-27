const express = require("express");
const {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  reassignDepartmentEmployees,
  deleteDepartment,
} = require("../controllers/departmentController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Require login for all department routes
router.use(protect);

router
  .route("/")
  .get(getAllDepartments)
  .post(authorize("admin"), createDepartment);

router
  .route("/:id/reassign")
  .put(authorize("admin", "hr"), reassignDepartmentEmployees);

router
  .route("/:id")
  .get(getDepartmentById)
  .put(authorize("admin", "hr"), updateDepartment)
  .delete(authorize("admin"), deleteDepartment);

module.exports = router;
