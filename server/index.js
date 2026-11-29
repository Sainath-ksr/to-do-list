const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors    = require('cors');

const connectDB    = require('./config/db');
const authRoutes   = require('./routes/auth');
const taskRoutes   = require('./routes/tasks');
const errorHandler = require('./middleware/errorHandler');
const logger       = require('./middleware/logger');

const app  = express();
const PORT = process.env.PORT || 5000;

console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`🔧 Port: ${PORT}`);
const maskedUri = (process.env.MONGODB_URI || '').replace(/:([^@]+)@/, ':****@');
console.log(`🔧 MONGODB_URI: ${process.env.MONGODB_URI ? '✅ Set' : '❌ Not set'}`);
console.log(`🔧 MONGODB_URI (masked): ${maskedUri}`);
console.log(`🔧 JWT_SECRET: ${process.env.JWT_SECRET ? '✅ Set' : '❌ Not set'}`);

// ── Middleware ───────────────────────────────────────────────
app.use(logger);

// In unified deployment (frontend served from same origin), allow same-origin.
// In decoupled deployment, set CLIENT_URL to your frontend domain.
const corsOrigin = process.env.NODE_ENV === 'production'
  ? (process.env.CLIENT_URL || true)
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(cors({
  origin: corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// Basic health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Todo API is running 🚀', timestamp: new Date() });
});

// Serve static frontend build in production if available
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  console.log('📂 Serving frontend from:', clientDistPath);
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  console.log('⚠️ No frontend build found at:', clientDistPath);
}

// Catch-all for any unmatched API route
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global Error Handler ─────────────────────────────────────
app.use(errorHandler);

// ── Database Connection and Server Startup ───────────────────
if (require.main === module) {
  console.log('🔌 Connecting to MongoDB...');
  connectDB()
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Server running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error(`💥 Server startup aborted: ${err.message}`);
      process.exit(1);
    });
}

module.exports = app;
