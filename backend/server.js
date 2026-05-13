// InvestIn Backend Server
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected to', process.env.MONGO_URI))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/realestate', require('./routes/realEstateRoutes'));
app.use('/api/gold', require('./routes/goldRoutes'));
app.use('/api/portfolio', require('./routes/portfolioRoutes'));
app.use('/api/chat', require('./routes/chatbotRoutes'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'InvestIn API running', timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
