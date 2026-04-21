// server/db/connection.js
const mongoose = require('mongoose');

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        console.warn("⚠️  WARNING: MONGO_URI not set. Running in demo mode without database.");
        console.warn("💡 To enable full functionality, set MONGO_URI in the .env file or run: npm install mongodb-memory-server");
        // In development/demo mode, skip actual DB connection
        return null;
    }
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log("🟢 MongoDB connected successfully.");
        return mongoose;
    } catch (error) {
        console.error("🔴 MongoDB Connection Failed:", error.message);
        // Don't exit in development mode - allow server to continue
        console.warn("⚠️  Server will continue running without database connection.");
        return null;
    }
};

module.exports = connectDB;
