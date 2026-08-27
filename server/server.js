const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const payrollRoutes = require("./routes/payrollRoutes");
const { initAttendanceCron } = require("./services/attendanceCron");
const User = require("./models/User");
const { seedActiveData } = require("./services/seedActiveData");
require("dotenv").config();

const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/payroll", payrollRoutes);

// Connect Database and initialize scheduled background tasks & auto-seeding
connectDB().then(async () => {
  initAttendanceCron();
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log("No users found in MongoDB database. Auto-seeding initial accounts & demo data...");
      await seedActiveData();
    }
  } catch (err) {
    console.error("Auto-seed error:", err.message);
  }
});

app.get("/", (req, res) => {
  res.json({
    message: "Employee Management API is running",
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;