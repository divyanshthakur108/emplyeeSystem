const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    date: {
      type: Date,
      required: true,
      default: Date.now,
    },

    checkIn: {
      type: Date,
      default: null,
    },

    checkOut: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["Present", "Absent", "Half Day", "Late"],
      default: "Present",
    },
  },
  {
    timestamps: true,
  }
);

// Index on user and date for fast queries
attendanceSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
