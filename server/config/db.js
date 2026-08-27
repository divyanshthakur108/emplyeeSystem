const mongoose = require("mongoose");

const connectDB = async () => {
    const primaryURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/employee_management";
    const localFallbackURI = "mongodb://127.0.0.1:27017/employee_management";

    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(primaryURI, {
            serverSelectionTimeoutMS: 5000,
        });
        console.log("MongoDB connected successfully to primary database");
    } catch (primaryError) {
        console.warn("Primary MongoDB connection failed:", primaryError.message);

        if (primaryURI !== localFallbackURI) {
            console.log("Attempting fallback connection to local MongoDB at", localFallbackURI);
            try {
                await mongoose.connect(localFallbackURI, {
                    serverSelectionTimeoutMS: 4000,
                });
                console.log("Connected successfully to local MongoDB fallback!");
                return;
            } catch (fallbackError) {
                console.error("Local MongoDB fallback also failed:", fallbackError.message);
            }
        }

        console.error("Critical: Could not connect to any MongoDB instance.");
        process.exit(1);
    }
};

module.exports = connectDB;