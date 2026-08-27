require("dotenv").config({ path: __dirname + "/../.env" });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Employee = require("../models/Employee");
const Department = require("../models/Department");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");

async function seedActiveData() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    // 1. Departments
    const departmentsData = [
      { departmentName: "Engineering", departmentCode: "ENG", description: "Software development, QA, and cloud architecture." },
      { departmentName: "Human Resources", departmentCode: "HR", description: "Talent acquisition, employee welfare, and payroll." },
      { departmentName: "Finance & Accounts", departmentCode: "FIN", description: "Financial reporting, billing, audits, and compliance." },
      { departmentName: "Product & Design", departmentCode: "PRD", description: "UI/UX design, user research, and product strategy." },
      { departmentName: "Marketing & Sales", departmentCode: "MKT", description: "Brand outreach, lead generation, and client relations." },
    ];

    for (const d of departmentsData) {
      await Department.findOneAndUpdate(
        { departmentName: d.departmentName },
        d,
        { upsert: true, new: true }
      );
    }
    console.log("Departments seeded.");

    // 2. Users & Employees
    const salt = await bcrypt.genSalt(10);

    const usersData = [
      {
        name: "Admin User",
        email: "admin@company.com",
        password: await bcrypt.hash("Admin@1234", salt),
        role: "admin",
      },
      {
        name: "HR Manager",
        email: "hr@company.com",
        password: await bcrypt.hash("Hr@123456", salt),
        role: "hr",
      },
      {
        name: "Rahul Sharma",
        email: "rahul@gmail.com",
        password: await bcrypt.hash("12345678", salt),
        role: "employee",
        empId: "EMP001",
        dept: "Engineering",
        designation: "Senior Software Engineer",
        phone: "+91 9876543210",
        salary: 75000,
      },
      {
        name: "Anjali Verma",
        email: "anjali@company.com",
        password: await bcrypt.hash("Anjali@1234", salt),
        role: "employee",
        empId: "EMP002",
        dept: "Product & Design",
        designation: "UI/UX Lead Designer",
        phone: "+91 9812345678",
        salary: 68000,
      },
      {
        name: "Vikram Patel",
        email: "vikram@company.com",
        password: await bcrypt.hash("Vikram@1234", salt),
        role: "employee",
        empId: "EMP003",
        dept: "Finance & Accounts",
        designation: "Senior Financial Analyst",
        phone: "+91 9845612378",
        salary: 62000,
      },
      {
        name: "Priya Nair",
        email: "priya@company.com",
        password: await bcrypt.hash("Priya@1234", salt),
        role: "employee",
        empId: "EMP004",
        dept: "Marketing & Sales",
        designation: "Marketing Specialist",
        phone: "+91 9765432109",
        salary: 58000,
      },
    ];

    const seededEmployees = [];

    for (const u of usersData) {
      let userDoc = await User.findOne({ email: u.email });
      if (!userDoc) {
        userDoc = await User.create({
          name: u.name,
          email: u.email,
          password: u.password,
          role: u.role,
        });
      } else {
        userDoc.name = u.name;
        userDoc.role = u.role;
        await userDoc.save();
      }

      if (u.empId) {
        let empDoc = await Employee.findOne({ employeeId: u.empId });
        if (!empDoc) {
          empDoc = await Employee.create({
            user: userDoc._id,
            employeeId: u.empId,
            department: u.dept,
            designation: u.designation,
            phone: u.phone,
            salary: u.salary,
            status: "active",
          });
        } else {
          empDoc.user = userDoc._id;
          empDoc.department = u.dept;
          empDoc.designation = u.designation;
          empDoc.salary = u.salary;
          await empDoc.save();
        }
        seededEmployees.push({ emp: empDoc, user: userDoc });
      }
    }
    console.log("Users and Employees seeded.");

    // Update department counts
    for (const d of departmentsData) {
      const count = await Employee.countDocuments({ department: d.departmentName, status: "active" });
      await Department.findOneAndUpdate({ departmentName: d.departmentName }, { totalEmployees: count });
    }

    // 3. Attendance Records (Last 10 days for seeded employees)
    const today = new Date();
    for (const { emp, user } of seededEmployees) {
      for (let i = 1; i <= 7; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        // skip weekends
        if (d.getDay() === 0 || d.getDay() === 6) continue;

        const dateStr = d.toISOString().split("T")[0];
        const existing = await Attendance.findOne({ user: user._id, date: new Date(dateStr) });
        if (!existing) {
          const isLate = i % 3 === 0;
          const checkIn = new Date(d);
          checkIn.setHours(isLate ? 9 : 9, isLate ? 42 : 15, 0, 0);

          const checkOut = new Date(d);
          checkOut.setHours(18, 10, 0, 0);

          await Attendance.create({
            user: user._id,
            date: new Date(dateStr),
            checkIn,
            checkOut,
            status: isLate ? "Late" : "Present",
          });
        }
      }
    }
    console.log("Attendance records seeded.");

    // 4. Leave Applications
    const leavesData = [
      {
        userEmail: "rahul@gmail.com",
        leaveType: "Sick Leave",
        startDate: new Date("2026-08-10"),
        endDate: new Date("2026-08-12"),
        reason: "Viral fever and doctor recommended recovery rest.",
        status: "Approved",
      },
      {
        userEmail: "rahul@gmail.com",
        leaveType: "Casual Leave",
        startDate: new Date("2026-09-02"),
        endDate: new Date("2026-09-03"),
        reason: "Attending family function.",
        status: "Pending",
      },
      {
        userEmail: "anjali@company.com",
        leaveType: "Paid Leave",
        startDate: new Date("2026-08-18"),
        endDate: new Date("2026-08-20"),
        reason: "Annual planned vacation.",
        status: "Approved",
      },
      {
        userEmail: "vikram@company.com",
        leaveType: "Sick Leave",
        startDate: new Date("2026-08-22"),
        endDate: new Date("2026-08-23"),
        reason: "Dental procedure.",
        status: "Approved",
      },
    ];

    for (const l of leavesData) {
      const u = await User.findOne({ email: l.userEmail });
      if (u) {
        const existing = await Leave.findOne({ user: u._id, startDate: l.startDate });
        if (!existing) {
          await Leave.create({
            user: u._id,
            leaveType: l.leaveType,
            startDate: l.startDate,
            endDate: l.endDate,
            reason: l.reason,
            status: l.status,
          });
        }
      }
    }
    console.log("Leaves seeded.");

    // 5. Payroll Records (January, February 2026 Paid, March 2026 Pending)
    const monthsToSeed = [
      { month: "January", year: 2026, status: "Paid", paidOn: new Date("2026-01-31") },
      { month: "February", year: 2026, status: "Paid", paidOn: new Date("2026-02-28") },
      { month: "March", year: 2026, status: "Pending", paidOn: null },
    ];

    for (const { emp } of seededEmployees) {
      for (const m of monthsToSeed) {
        const existing = await Payroll.findOne({ employee: emp._id, month: m.month, year: m.year });
        if (!existing) {
          const basic = emp.salary || 50000;
          const allowances = {
            hra: Math.round(basic * 0.2),
            da: Math.round(basic * 0.1),
            other: 2000,
          };
          const deductions = {
            tax: Math.round(basic * 0.05),
            pf: Math.round(basic * 0.12),
            other: 500,
          };
          const totalAllow = allowances.hra + allowances.da + allowances.other;
          const totalDeduct = deductions.tax + deductions.pf + deductions.other;
          const net = basic + totalAllow - totalDeduct;

          await Payroll.create({
            employee: emp._id,
            month: m.month,
            year: m.year,
            basicSalary: basic,
            allowances,
            deductions,
            netSalary: net,
            status: m.status,
            paidOn: m.paidOn,
          });
        }
      }
    }
    console.log("Payroll records seeded.");
    console.log("✅ All active database demo data seeded successfully!");
  } catch (err) {
    console.error("Seeding error:", err);
  }
}

if (require.main === module) {
  seedActiveData().then(() => process.exit(0));
}

module.exports = { seedActiveData };
