const express = require('express');
const router = express.Router();
const Article = require('../models/Article');

// Hardcoded mock data from your frontend context, as these are simple lookups
const categoriesData = ['Football', 'Basketball', 'Tennis', 'Formula 1', 'American Football', 'Baseball', 'Hockey', 'Golf'];
const teamsData = [
  'Manchester United', 'Arsenal', 'Chelsea', 'Liverpool', 'Manchester City',
  'Los Angeles Lakers', 'Golden State Warriors', 'Boston Celtics', 'Miami Heat',
  'Red Bull Racing', 'Mercedes AMG', 'Ferrari', 'McLaren',
  'NFL', 'NBA', 'MLB', 'NHL', 'PGA', 'FIFA'
];

// @route GET /api/categories
// @desc Get all distinct categories
router.get('/categories', async (req, res) => {
  try {
    // In a real application, you might fetch distinct categories from the DB:
    // const distinctCategories = await Article.distinct('category');
    // res.json({ data: ['All', ...distinctCategories] });
    
    // Using mock data for simplicity based on frontend's context
    res.json({ data: categoriesData });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route GET /api/teams
// @desc Get all teams, optionally filtered by category
router.get('/teams', async (req, res) => {
  const { category } = req.query;
  try {
    let resultTeams = teamsData;

    // A more realistic scenario would filter based on category in the DB:
    if (category) {
       // Example logic for linking teams to categories (this requires more complex setup)
       if (category === 'Football') {
           resultTeams = ['Manchester United', 'Arsenal', 'Chelsea', 'Liverpool'];
       } else if (category === 'Basketball') {
           resultTeams = ['Los Angeles Lakers', 'Golden State Warriors', 'Boston Celtics'];
       }
       // Fallback to all teams if filter is unknown
    }

    // Add 'All Teams' option which the frontend expects
    res.json({ data: ['All Teams', ...new Set(resultTeams)] });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;