const mongoose = require('mongoose');

// Utility to connect to a specific database on localhost
const connectDB = async (dbName) => {
  try {
    const mongoURI = process.env.MONGO_URI || `mongodb://localhost:27017/${dbName}`;
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,  // Timeout after 5 seconds if can't connect
      socketTimeoutMS: 45000,          // Timeout socket after 45 seconds
    });
    console.log(`[${dbName}] MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`[${dbName}] MongoDB Connection Error: ${error.message}`);
    console.error(`Please ensure MongoDB is installed and running on localhost:27017, or set MONGO_URI in your environment.`);
    process.exit(1);
  }
};

module.exports = connectDB;
