import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Post } from '../models/Post.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { decodeCursor, encodeCursor } from '../utils/cursor.js';
import {
  clearAuthCookies,
  issueTokenPair,
  setAuthCookies,
} from '../services/tokenService.js';
import {
  deleteCloudinaryImage,
  deleteCloudinaryImages,
  uploadImageBuffer,
} from '../services/cloudinaryService.js';
import {
  removeUserInteractionsFromPosts,
  syncUsernameAcrossPosts,
} from '../services/usernameSyncService.js';
import { queryPostsFeed } from './postController.js';

export function createUserController(env) {
  const searchUsers = asyncHandler(async (req, res) => {
    const { q, cursor, limit } = req.validatedQuery;
    const hasQuery = Boolean(q && q.trim().length > 0);
    const sortMode = hasQuery ? 'relevance' : 'newest';

    if (hasQuery) {
      const pipeline = [{ $match: { $text: { $search: q.trim() } } }];
      pipeline.push({ $addFields: { score: { $meta: 'textScore' } } });

      if (cursor) {
        const decoded = decodeCursor(cursor, sortMode);
        const cursorScore = Number(decoded.v);
        if (!Number.isFinite(cursorScore)) {
          throw new AppError(400, 'Invalid cursor score.', 'INVALID_CURSOR');
        }
        const cursorId = new mongoose.Types.ObjectId(decoded.id);
        pipeline.push({
          $match: {
            $or: [
              { score: { $lt: cursorScore } },
              { score: cursorScore, _id: { $lt: cursorId } },
            ],
          },
        });
      }

      pipeline.push(
        { $sort: { score: -1, _id: -1 } },
        { $limit: limit + 1 },
        {
          $project: {
            username: 1,
            displayName: 1,
            bio: 1,
            avatar: 1,
            createdAt: 1,
            updatedAt: 1,
            score: 1,
          },
        }
      );

      const docs = await User.aggregate(pipeline);
      const hasMore = docs.length > limit;
      const items = hasMore ? docs.slice(0, limit) : docs;
      const last = items[items.length - 1];
      const nextCursor =
        hasMore && last
          ? encodeCursor({ sort: sortMode, v: last.score, id: last._id.toString() })
          : null;

      return res.status(200).json({
        success: true,
        data: {
          users: items.map((u) => ({
            id: u._id.toString(),
            username: u.username,
            displayName: u.displayName || u.username,
            bio: u.bio || '',
            avatar: u.avatar || null,
            createdAt: u.createdAt,
            updatedAt: u.updatedAt,
          })),
          pagination: {
            nextCursor,
            hasMore,
            limit,
          },
        },
      });
    }

    const filter = {};
    if (cursor) {
      const decoded = decodeCursor(cursor, sortMode);
      const cursorDate = new Date(decoded.v);
      if (Number.isNaN(cursorDate.getTime())) {
        throw new AppError(400, 'Invalid cursor timestamp.', 'INVALID_CURSOR');
      }
      const cursorId = new mongoose.Types.ObjectId(decoded.id);
      filter.$or = [
        { createdAt: { $lt: cursorDate } },
        { createdAt: cursorDate, _id: { $lt: cursorId } },
      ];
    }

    const docs = await User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1);

    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const last = items[items.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeCursor({ sort: sortMode, v: last.createdAt.toISOString(), id: last._id.toString() })
        : null;

    return res.status(200).json({
      success: true,
      data: {
        users: items.map((u) => u.toPublicJSON()),
        pagination: {
          nextCursor,
          hasMore,
          limit,
        },
      },
    });
  });

  const getPublicProfile = asyncHandler(async (req, res) => {
    const { username } = req.validatedParams;
    const user = await User.findOne({ username });
    if (!user) {
      throw new AppError(404, `User '@${username}' not found.`, 'USER_NOT_FOUND');
    }

    const postCount = await Post.countDocuments({ 'author.userId': user._id });

    res.status(200).json({
      success: true,
      data: {
        user: {
          ...user.toPublicJSON(),
          postCount,
        },
      },
    });
  });

  const getUserPosts = asyncHandler(async (req, res) => {
    const { username } = req.validatedParams;
    const user = await User.findOne({ username }).select('_id username').lean();
    if (!user) {
      throw new AppError(404, `User '@${username}' not found.`, 'USER_NOT_FOUND');
    }

    const result = await queryPostsFeed({
      query: req.validatedQuery,
      authorUserId: user._id,
      viewerId: req.user?._id || null,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  const updateProfile = asyncHandler(async (req, res) => {
    const updates = req.validatedBody;
    const previousUsername = req.user.username;
    const isUsernameChanging =
      updates.username !== undefined && updates.username !== previousUsername;

    if (isUsernameChanging) {
      const existing = await User.findOne({
        username: updates.username,
        _id: { $ne: req.user._id },
      })
        .select('_id')
        .lean();
      if (existing) {
        throw new AppError(409, 'This username is already taken.', 'USERNAME_TAKEN', {
          field: 'username',
        });
      }
    }

    const setFields = {};
    if (updates.username !== undefined) setFields.username = updates.username;
    if (updates.displayName !== undefined) setFields.displayName = updates.displayName;
    if (updates.bio !== undefined) setFields.bio = updates.bio;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: setFields },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      throw new AppError(404, 'User account not found.', 'USER_NOT_FOUND');
    }

    if (isUsernameChanging) {
      await syncUsernameAcrossPosts(updatedUser._id, updatedUser.username);
    }

    res.status(200).json({
      success: true,
      data: {
        user: updatedUser.toPrivateJSON(),
      },
    });
  });

  const updateAvatar = asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError(400, 'Please upload an avatar image file under field name \'avatar\'.', 'AVATAR_REQUIRED');
    }

    const previousPublicId = req.user.avatar?.publicId || null;
    const uploadedAvatar = await uploadImageBuffer(req.file.buffer, env, {
      subfolder: 'avatars',
      transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
    });

    let updatedUser;
    try {
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { avatar: uploadedAvatar } },
        { new: true, runValidators: true }
      );
      if (!updatedUser) {
        await deleteCloudinaryImage(uploadedAvatar.publicId, env);
        throw new AppError(404, 'User account not found.', 'USER_NOT_FOUND');
      }
    } catch (err) {
      await deleteCloudinaryImage(uploadedAvatar.publicId, env);
      throw err;
    }

    if (previousPublicId) {
      await deleteCloudinaryImage(previousPublicId, env);
    }

    res.status(200).json({
      success: true,
      data: {
        user: updatedUser.toPrivateJSON(),
      },
    });
  });

  const deleteAvatar = asyncHandler(async (req, res) => {
    const previousPublicId = req.user.avatar?.publicId || null;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatar: null } },
      { new: true }
    );

    if (previousPublicId) {
      await deleteCloudinaryImage(previousPublicId, env);
    }

    res.status(200).json({
      success: true,
      data: {
        user: updatedUser.toPrivateJSON(),
      },
    });
  });

  const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.validatedBody;

    const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion');
    if (!user) {
      throw new AppError(404, 'User account not found.', 'USER_NOT_FOUND');
    }

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      throw new AppError(401, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
    }

    const newHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      {
        $set: { passwordHash: newHash },
        $inc: { tokenVersion: 1 },
      },
      { new: true }
    ).select('+tokenVersion');

    const tokens = issueTokenPair(updatedUser, env);
    setAuthCookies(res, tokens, env);

    res.status(200).json({
      success: true,
      data: {
        message: 'Password updated successfully. Other sessions have been revoked.',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    });
  });

  const deleteAccount = asyncHandler(async (req, res) => {
    const { password } = req.validatedBody;

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      throw new AppError(404, 'User account not found.', 'USER_NOT_FOUND');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new AppError(401, 'Password confirmation is incorrect.', 'INVALID_PASSWORD');
    }

    // Collect Cloudinary assets for user's posts and avatar before removing DB records.
    const userPosts = await Post.find({ 'author.userId': user._id })
      .select('images.publicId')
      .lean();

    const imagePublicIds = [];
    for (const post of userPosts) {
      for (const img of post.images || []) {
        if (img.publicId) imagePublicIds.push(img.publicId);
      }
    }
    if (user.avatar?.publicId) {
      imagePublicIds.push(user.avatar.publicId);
    }

    await Post.deleteMany({ 'author.userId': user._id });
    await removeUserInteractionsFromPosts(user._id);
    await User.deleteOne({ _id: user._id });

    await deleteCloudinaryImages(imagePublicIds, env);
    clearAuthCookies(res, env);

    res.status(200).json({
      success: true,
      data: {
        message: 'Account and associated content deleted successfully.',
      },
    });
  });

  return {
    searchUsers,
    getPublicProfile,
    getUserPosts,
    updateProfile,
    updateAvatar,
    deleteAvatar,
    changePassword,
    deleteAccount,
  };
}

