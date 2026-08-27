const cron = require("node-cron");
const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");

/**
 * Mark active employees with no attendance record as 'Absent' for the given date.
 * Excludes weekends (Saturday & Sunday) and employees with Approved Leave.
 */
const markDailyAbsents = async (targetDate = new Date()) => {
  try {
    const dayOfWeek = targetDate.getDay();
    // 0 = Sunday, 6 = Saturday
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      console.log(`[Attendance Cron] Skipping weekend date: ${targetDate.toDateString()}`);
      return { skippedWeekend: true };
    }

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const activeEmployees = await Employee.find({ status: "active" });

    let markedAbsentCount = 0;
    let onLeaveCount = 0;
    let presentCount = 0;

    for (const emp of activeEmployees) {
      if (!emp.user) continue;

      // 1. Check if attendance already logged today
      const existingAttendance = await Attendance.findOne({
        user: emp.user,
        date: { $gte: startOfDay, $lte: endOfDay },
      });

      if (existingAttendance) {
        presentCount++;
        continue;
      }

      // 2. Check if on Approved Leave today
      const approvedLeave = await Leave.findOne({
        user: emp.user,
        status: "Approved",
        startDate: { $lte: endOfDay },
        endDate: { $gte: startOfDay },
      });

      if (approvedLeave) {
        onLeaveCount++;
        continue;
      }

      // 3. Mark as Absent
      await Attendance.create({
        user: emp.user,
        date: startOfDay,
        checkIn: null,
        checkOut: null,
        status: "Absent",
      });

      markedAbsentCount++;
    }

    console.log(
      `[Attendance Cron] Processed ${activeEmployees.length} employees on ${targetDate.toDateString()}: ${markedAbsentCount} marked Absent, ${onLeaveCount} on Approved Leave, ${presentCount} logged attendance.`
    );

    return {
      date: targetDate.toDateString(),
      totalActive: activeEmployees.length,
      markedAbsentCount,
      onLeaveCount,
      presentCount,
    };
  } catch (error) {
    console.error("[Attendance Cron Error]:", error);
    throw error;
  }
};

/**
 * Initialize the end-of-day scheduled job (runs daily at 23:59)
 */
const initAttendanceCron = () => {
  // Runs every day at 11:59 PM (23:59)
  cron.schedule("59 23 * * *", async () => {
    console.log("[Attendance Cron] Running scheduled end-of-day absent marker...");
    try {
      await markDailyAbsents(new Date());
    } catch (err) {
      console.error("[Attendance Cron Job Failed]:", err);
    }
  });

  console.log("⏰ Attendance daily cron job scheduled (Runs at 23:59 every day)");
};

module.exports = {
  markDailyAbsents,
  initAttendanceCron,
};
