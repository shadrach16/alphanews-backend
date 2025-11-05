const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger'); // 👈 ADD THIS LINE
// Import Routes
const articleRoutes = require('./routes/articleRoutes');
const metaRoutes = require('./routes/metaRoutes');


// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors()); // Enable CORS for your frontend application
app.use(express.json()); // Body parser for JSON requests


app.use(requestLogger); // 👈 ADD THIS LINE

// Mount Routes
// All your API routes start with /api
app.use('/api/articles', articleRoutes);
app.use('/api', metaRoutes); // /api/categories and /api/teams

// Simple health check route
app.get('/', (req, res) => {
  res.send('Alpha News API is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API Base URL: http://localhost:${PORT}/api`);
});