const { z } = require("zod");

const monthsEnum = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const generatePayrollSchema = z.object({
  employeeId: z.string().min(1, "Employee ID is required"),
  month: z.enum(monthsEnum, {
    errorMap: () => ({ message: "Please select a valid month (e.g. January, February)" }),
  }),
  year: z.coerce
    .number()
    .int()
    .min(2000, "Year must be 2000 or later")
    .max(2100, "Year must be before 2100"),
  basicSalary: z.coerce.number().min(0, "Basic salary cannot be negative").optional(),
  allowances: z
    .object({
      hra: z.coerce.number().min(0, "HRA cannot be negative").default(0),
      da: z.coerce.number().min(0, "DA cannot be negative").default(0),
      other: z.coerce.number().min(0, "Other allowances cannot be negative").default(0),
    })
    .default({ hra: 0, da: 0, other: 0 }),
  deductions: z
    .object({
      tax: z.coerce.number().min(0, "Tax cannot be negative").default(0),
      pf: z.coerce.number().min(0, "PF cannot be negative").default(0),
      other: z.coerce.number().min(0, "Other deductions cannot be negative").default(0),
    })
    .default({ tax: 0, pf: 0, other: 0 }),
});

const generateBulkPayrollSchema = z.object({
  month: z.enum(monthsEnum, {
    errorMap: () => ({ message: "Please select a valid month" }),
  }),
  year: z.coerce
    .number()
    .int()
    .min(2000, "Year must be 2000 or later")
    .max(2100, "Year must be before 2100"),
  defaultAllowances: z
    .object({
      hra: z.coerce.number().min(0).default(0),
      da: z.coerce.number().min(0).default(0),
      other: z.coerce.number().min(0).default(0),
    })
    .optional(),
  defaultDeductions: z
    .object({
      tax: z.coerce.number().min(0).default(0),
      pf: z.coerce.number().min(0).default(0),
      other: z.coerce.number().min(0).default(0),
    })
    .optional(),
});

const updatePayrollSchema = z.object({
  basicSalary: z.coerce.number().min(0, "Basic salary cannot be negative").optional(),
  allowances: z
    .object({
      hra: z.coerce.number().min(0, "HRA cannot be negative").optional(),
      da: z.coerce.number().min(0, "DA cannot be negative").optional(),
      other: z.coerce.number().min(0, "Other allowances cannot be negative").optional(),
    })
    .optional(),
  deductions: z
    .object({
      tax: z.coerce.number().min(0, "Tax cannot be negative").optional(),
      pf: z.coerce.number().min(0, "PF cannot be negative").optional(),
      other: z.coerce.number().min(0, "Other deductions cannot be negative").optional(),
    })
    .optional(),
});

// Middleware factory for Zod validation
const validate = (schema) => (req, res, next) => {
  try {
    const validatedData = schema.parse(req.body);
    req.body = validatedData;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map((e) => e.message).join(", ");
      return res.status(400).json({
        message: errorMessages || "Validation error",
        errors: error.errors,
      });
    }
    return res.status(400).json({ message: "Invalid request data" });
  }
};

module.exports = {
  generatePayrollSchema,
  generateBulkPayrollSchema,
  updatePayrollSchema,
  validate,
  monthsEnum,
};
