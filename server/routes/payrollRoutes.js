const express = require("express");
const router = express.Router();
const {
  generatePayroll,
  generateBulkPayroll,
  getMyPayroll,
  getAllPayroll,
  getPayrollById,
  markAsPaid,
  updatePayroll,
  deletePayroll,
} = require("../controllers/payrollController");

const { protect, authorize } = require("../middleware/authMiddleware");
const {
  generatePayrollSchema,
  generateBulkPayrollSchema,
  updatePayrollSchema,
  validate,
} = require("../validators/payrollValidator");

// Employee route: Fetch own payroll history
router.get("/my", protect, getMyPayroll);

// Admin / HR routes: List and generate
router.get("/", protect, authorize("admin", "hr"), getAllPayroll);
router.post("/generate", protect, authorize("admin", "hr"), validate(generatePayrollSchema), generatePayroll);
router.post("/generate-bulk", protect, authorize("admin", "hr"), validate(generateBulkPayrollSchema), generateBulkPayroll);

// Individual payroll record routes (Role & Ownership protected inside controller)
router.get("/:id", protect, getPayrollById);

// Admin-only: Mark as paid
router.put("/:id/pay", protect, authorize("admin"), markAsPaid);

// Admin / HR: Update pending record
router.put("/:id", protect, authorize("admin", "hr"), validate(updatePayrollSchema), updatePayroll);

// Admin-only: Delete pending record
router.delete("/:id", protect, authorize("admin"), deletePayroll);

module.exports = router;
