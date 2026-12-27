import mongoose from 'mongoose';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
    width: { type: Number },
    height: { type: Number },
    format: { type: String },
    bytes: { type: Number },
  },
  { _id: false }
);

const authorSnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
  },
  { _id: false }
);

const likeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: authorSnapshotSchema,
      required: true,
    },
    text: {
      type: String,
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
      default: '',
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length <= 10;
        },
        message: 'Post cannot contain more than 10 images',
      },
    },
    likes: {
      type: [likeSchema],
      default: [],
    },
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    commentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'posts',
    timestamps: true,
    versionKey: false,
  }
);

// Schema-level guarantee: reject empty posts (neither text nor image)
postSchema.pre('validate', function ensureNonEmptyPost(next) {
  const hasText = typeof this.text === 'string' && this.text.trim().length > 0;
  const hasImages = Array.isArray(this.images) && this.images.length > 0;
  if (!hasText && !hasImages) {
    this.invalidate(
      'text',
      'Post must contain text, at least one image, or both.'
    );
  }
  next();
});

// Feed sorting and cursor-based pagination indexes
postSchema.index({ createdAt: -1, _id: -1 }, { name: 'posts_created_desc' });
postSchema.index({ createdAt: 1, _id: 1 }, { name: 'posts_created_asc' });
postSchema.index({ likeCount: -1, _id: -1 }, { name: 'posts_popular_desc' });
postSchema.index({ commentCount: -1, _id: -1 }, { name: 'posts_commented_desc' });

// Author profile feed indexes
postSchema.index(
  { 'author.userId': 1, createdAt: -1, _id: -1 },
  { name: 'posts_author_created_desc' }
);
postSchema.index(
  { 'author.userId': 1, likeCount: -1, _id: -1 },
  { name: 'posts_author_popular_desc' }
);
postSchema.index(
  { 'author.userId': 1, commentCount: -1, _id: -1 },
  { name: 'posts_author_commented_desc' }
);

// Embedded user reference indexes for fast lookups, username sync, and account deletion
postSchema.index({ 'likes.userId': 1 }, { name: 'posts_likes_user' });
postSchema.index({ 'comments.userId': 1 }, { name: 'posts_comments_user' });

// Full-text search index (one text index per collection)
postSchema.index(
  { text: 'text', 'author.username': 'text', 'comments.text': 'text' },
  {
    name: 'posts_search_text',
    weights: { text: 10, 'author.username': 5, 'comments.text': 1 },
  }
);

export const Post = mongoose.model('Post', postSchema);

