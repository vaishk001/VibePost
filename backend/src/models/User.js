import mongoose from 'mongoose';

const avatarSchema = new mongoose.Schema(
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

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [
        /^[a-z0-9](?:[a-z0-9_]*[a-z0-9])?$/,
        'Username may contain only lowercase letters, numbers, and underscores, and cannot start or end with an underscore',
      ],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: [60, 'Display name cannot exceed 60 characters'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [280, 'Bio cannot exceed 280 characters'],
      default: '',
    },
    avatar: {
      type: avatarSchema,
      default: null,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
  },
  {
    collection: 'users',
    timestamps: true,
    versionKey: false,
  }
);

// Indexes
userSchema.index({ email: 1 }, { unique: true, name: 'users_email_unique' });
userSchema.index({ username: 1 }, { unique: true, name: 'users_username_unique' });
userSchema.index({ createdAt: -1, _id: -1 }, { name: 'users_created_desc' });
userSchema.index(
  { username: 'text', displayName: 'text' },
  {
    name: 'users_search_text',
    weights: { username: 10, displayName: 5 },
  }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    username: this.username,
    displayName: this.displayName || this.username,
    bio: this.bio || '',
    avatar: this.avatar || null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

userSchema.methods.toPrivateJSON = function toPrivateJSON() {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    displayName: this.displayName || this.username,
    bio: this.bio || '',
    avatar: this.avatar || null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);

