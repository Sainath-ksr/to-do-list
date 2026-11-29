const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || typeof uri !== 'string' || uri.trim() === '') {
    console.error('❌ MongoDB configuration error: MONGODB_URI is not defined or is empty in environment variables.');
    console.error('👉 Please configure MONGODB_URI in your server/.env file (see .env.example for reference).');
    throw new Error('MONGODB_URI is not configured');
  }

  try {
    const conn = await mongoose.connect(uri.trim());
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    throw error;
  }
};

module.exports = connectDB;
