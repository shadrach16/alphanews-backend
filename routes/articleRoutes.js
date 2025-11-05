const express = require('express');
const Article = require('../models/Article');
const Comment = require('../models/Comment');
const router = express.Router();

// Helper to format the paginated response
const createPaginatedResponse = (data, page, limit, total) => ({
  data: data,
  pagination: {
    page: parseInt(page),
    limit: parseInt(limit),
    total: total,
    totalPages: Math.ceil(total / limit),
  },
});

// --- ARTICLES ROUTES ---

// @route GET /api/articles
// @desc Get all articles with filtering, sorting, and pagination
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      category,
      team,
      sortBy = 'latest',
      featured,
      trending,
    } = req.query;

    const query = {};
    const pageLimit = parseInt(limit);
    const skip = (parseInt(page) - 1) * pageLimit;
    let sortOptions = { publishDate: -1 }; // default to latest


    // Filtering
    if (category && category !== 'All') query.category = category;
    if (team && team !== 'All Teams') query.team = team;
    if (featured === 'true') query.featured = true;
    if (trending === 'true') query.trending = true;

    // Search
    if (search) {
      query.$text = { $search: search };
      // Add text score for relevance sorting
      sortOptions = { score: { $meta: 'textScore' } };
    }

    // Sorting
    if (sortBy === 'popular') sortOptions = { likes: -1 };
    if (sortBy === 'views') sortOptions = { views: -1 };
    if (sortBy === 'oldest') sortOptions = { publishDate: 1 };

    const total = await Article.countDocuments(query);
    const articles = await Article.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(pageLimit);

    res.json(createPaginatedResponse(articles, page, limit, total));
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route GET /api/articles/:id
// @desc Get a single article by ID
router.get('/:id', async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: 'Article not found' });
    res.json({ data: article });
  } catch (error) {
    if (error.kind === 'ObjectId') return res.status(404).json({ message: 'Article not found' });
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route POST /api/articles
// @desc Create a new article (Admin)
router.post('/', async (req, res) => {
  try {
    const newArticle = new Article(req.body);
    const article = await newArticle.save();
    res.status(201).json({ data: article });
  } catch (error) {
    res.status(400).json({ message: 'Invalid article data', details: error.message });
  }
});

// @route PUT /api/articles/:id
// @desc Update an article (Admin)
router.put('/:id', async (req, res) => {
  try {
    const article = await Article.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true } // Return the updated document
    );
    if (!article) return res.status(404).json({ message: 'Article not found' });
    res.json({ data: article });
  } catch (error) {
    if (error.kind === 'ObjectId') return res.status(404).json({ message: 'Article not found' });
    res.status(400).json({ message: 'Invalid update data', details: error.message });
  }
});

// @route DELETE /api/articles/:id
// @desc Delete an article (Admin)
router.delete('/:id', async (req, res) => {
  try {
    const article = await Article.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ message: 'Article not found' });
    
    // Also delete all associated comments
    await Comment.deleteMany({ articleId: req.params.id });

    res.json({ message: 'Article and all associated comments deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route POST /api/articles/:id/views
// @desc Increment article views
router.post('/:id/views', async (req, res) => {
  try {
    await Article.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    res.json({ message: 'Views incremented' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route POST /api/articles/:id/likes
// @desc Increment article likes
router.post('/:id/likes', async (req, res) => {
  try {
    const article = await Article.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes: 1 } },
      { new: true }
    );
    if (!article) return res.status(404).json({ message: 'Article not found' });
    res.json({ data: article });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// --- COMMENTS ROUTES ---

// @route GET /api/articles/:articleId/comments
// @desc Get all comments for an article
router.get('/:articleId/comments', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageLimit = parseInt(limit);
    const skip = (parseInt(page) - 1) * pageLimit;
    
    // Ensure the article exists
    const article = await Article.findById(req.params.articleId);
    if (!article) return res.status(404).json({ message: 'Article not found' });

    const query = { articleId: req.params.articleId };
    const total = await Comment.countDocuments(query);
    const comments = await Comment.find(query)
      .sort({ timestamp: -1 }) // Sort by newest first
      .skip(skip)
      .limit(pageLimit);

    res.json(createPaginatedResponse(comments, page, limit, total));
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route POST /api/articles/:articleId/comments
// @desc Add a new comment to an article
router.post('/:articleId/comments', async (req, res) => {
  try {
    // Ensure the article exists
    const article = await Article.findById(req.params.articleId);
    if (!article) return res.status(404).json({ message: 'Article not found' });

    const newComment = new Comment({
      articleId: req.params.articleId,
      author: req.body.author || 'Anonymous', // Fallback for author
      content: req.body.content,
    });

    const comment = await newComment.save();
    res.status(201).json({ data: comment });
  } catch (error) {
    res.status(400).json({ message: 'Invalid comment data', details: error.message });
  }
});

// @route POST /api/articles/:articleId/comments/:commentId/like
// @desc Like a comment
router.post('/:articleId/comments/:commentId/like', async (req, res) => {
  try {
    const comment = await Comment.findByIdAndUpdate(
      req.params.commentId,
      { $inc: { likes: 1 } },
      { new: true }
    );
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    res.json({ data: comment });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route DELETE /api/articles/:articleId/comments/:commentId
// @desc Delete a comment
router.delete('/:articleId/comments/:commentId', async (req, res) => {
  try {
    const comment = await Comment.findOneAndDelete({
      _id: req.params.commentId,
      articleId: req.params.articleId,
    });
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    res.json({ message: 'Comment deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});


module.exports = router;