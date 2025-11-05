const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
  articleId: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Article',
    required: true,
    index: true // Index for quick lookup by article
  },
  author: { type: String, required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  likes: { type: Number, default: 0 },
}, {
  timestamps: true
});

module.exports = mongoose.model('Comment', CommentSchema);