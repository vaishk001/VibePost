import mongoose from 'mongoose';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { decodeCursor, encodeCursor } from '../utils/cursor.js';
import {
  deleteCloudinaryImages,
  uploadMultipleImageBuffers,
} from '../services/cloudinaryService.js';

async function loadAuthorProfiles(posts) {
  const userIds = new Set();
  for (const post of posts) {
    if (post.author?.userId) {
      userIds.add(post.author.userId.toString());
    }
  }
  if (userIds.size === 0) return new Map();

  const users = await User.find({
    _id: { $in: [...userIds].map((id) => new mongoose.Types.ObjectId(id)) },
  })
    .select('username displayName avatar')
    .lean();

  const map = new Map();
  for (const u of users) {
    map.set(u._id.toString(), u);
  }
  return map;
}

function serializeComment(comment) {
  return {
    id: comment._id.toString(),
    userId: comment.userId.toString(),
    username: comment.username,
    text: comment.text,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}

function serializeLike(like) {
  return {
    userId: like.userId.toString(),
    username: like.username,
    createdAt: like.createdAt,
  };
}

function serializePost(post, authorMap, viewerId, { includeAllInteractions = false } = {}) {
  const authorIdStr = post.author.userId.toString();
  const profile = authorMap.get(authorIdStr);
  const viewerIdStr = viewerId ? viewerId.toString() : null;

  const likesArr = Array.isArray(post.likes) ? post.likes : [];
  const commentsArr = Array.isArray(post.comments) ? post.comments : [];

  const isLikedByMe =
    typeof post.isLikedByMe === 'boolean'
      ? post.isLikedByMe
      : viewerIdStr
        ? likesArr.some((l) => l.userId.toString() === viewerIdStr)
        : false;

  const serializedLikes = includeAllInteractions
    ? likesArr.map(serializeLike)
    : likesArr.slice(-10).map(serializeLike);

  const serializedComments = includeAllInteractions
    ? commentsArr.map(serializeComment)
    : commentsArr.slice(-3).map(serializeComment);

  return {
    id: post._id.toString(),
    author: {
      userId: authorIdStr,
      username: profile?.username || post.author.username,
      displayName: profile?.displayName || profile?.username || post.author.username,
      avatar: profile?.avatar || null,
    },
    text: post.text || '',
    images: post.images || [],
    likeCount: post.likeCount ?? likesArr.length,
    commentCount: post.commentCount ?? commentsArr.length,
    isLikedByMe,
    likes: serializedLikes,
    comments: serializedComments,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

function buildCursorCondition(sortMode, cursorString) {
  const decoded = decodeCursor(cursorString, sortMode);
  const cursorId = new mongoose.Types.ObjectId(decoded.id);

  switch (sortMode) {
    case 'newest': {
      const date = new Date(decoded.v);
      if (Number.isNaN(date.getTime())) {
        throw new AppError(400, 'Invalid cursor timestamp.', 'INVALID_CURSOR');
      }
      return {
        $or: [
          { createdAt: { $lt: date } },
          { createdAt: date, _id: { $lt: cursorId } },
        ],
      };
    }
    case 'oldest': {
      const date = new Date(decoded.v);
      if (Number.isNaN(date.getTime())) {
        throw new AppError(400, 'Invalid cursor timestamp.', 'INVALID_CURSOR');
      }
      return {
        $or: [
          { createdAt: { $gt: date } },
          { createdAt: date, _id: { $gt: cursorId } },
        ],
      };
    }
    case 'popular': {
      const count = Number(decoded.v);
      if (!Number.isInteger(count) || count < 0) {
        throw new AppError(400, 'Invalid cursor like count.', 'INVALID_CURSOR');
      }
      return {
        $or: [
          { likeCount: { $lt: count } },
          { likeCount: count, _id: { $lt: cursorId } },
        ],
      };
    }
    case 'most_commented': {
      const count = Number(decoded.v);
      if (!Number.isInteger(count) || count < 0) {
        throw new AppError(400, 'Invalid cursor comment count.', 'INVALID_CURSOR');
      }
      return {
        $or: [
          { commentCount: { $lt: count } },
          { commentCount: count, _id: { $lt: cursorId } },
        ],
      };
    }
    case 'relevance': {
      const score = Number(decoded.v);
      if (!Number.isFinite(score)) {
        throw new AppError(400, 'Invalid cursor relevance score.', 'INVALID_CURSOR');
      }
      return {
        $or: [
          { score: { $lt: score } },
          { score, _id: { $lt: cursorId } },
        ],
      };
    }
    default:
      throw new AppError(400, `Unsupported sort mode '${sortMode}'.`, 'INVALID_SORT');
  }
}

function getCursorValueForPost(sortMode, post) {
  switch (sortMode) {
    case 'newest':
    case 'oldest':
      return post.createdAt.toISOString();
    case 'popular':
      return post.likeCount ?? 0;
    case 'most_commented':
      return post.commentCount ?? 0;
    case 'relevance':
      return post.score;
    default:
      return post.createdAt.toISOString();
  }
}

function getSortSpec(sortMode) {
  switch (sortMode) {
    case 'newest':
      return { createdAt: -1, _id: -1 };
    case 'oldest':
      return { createdAt: 1, _id: 1 };
    case 'popular':
      return { likeCount: -1, _id: -1 };
    case 'most_commented':
      return { commentCount: -1, _id: -1 };
    case 'relevance':
      return { score: -1, _id: -1 };
    default:
      return { createdAt: -1, _id: -1 };
  }
}

export async function queryPostsFeed({ query, authorUserId = null, viewerId = null }) {
  const { q, author, sort, cursor, limit } = query;
  const searchTerm = q && q.trim().length > 0 ? q.trim() : null;

  if (!searchTerm && sort === 'relevance') {
    throw new AppError(
      400,
      "Sort order 'relevance' requires a non-empty search query 'q'.",
      'INVALID_SORT'
    );
  }

  const sortMode = sort || (searchTerm ? 'relevance' : 'newest');
  const matchConditions = [];

  if (authorUserId) {
    matchConditions.push({ 'author.userId': authorUserId });
  } else if (author) {
    const authorDoc = await User.findOne({ username: author }).select('_id').lean();
    if (!authorDoc) {
      return {
        posts: [],
        pagination: {
          nextCursor: null,
          hasMore: false,
          limit,
          sort: sortMode,
        },
      };
    }
    matchConditions.push({ 'author.userId': authorDoc._id });
  }

  if (searchTerm) {
    matchConditions.push({ $text: { $search: searchTerm } });
  }

  let docs;
  const feedProjection = {
    author: 1,
    text: 1,
    images: 1,
    likeCount: 1,
    commentCount: 1,
    createdAt: 1,
    updatedAt: 1,
    isLikedByMe: viewerId
      ? { $in: [viewerId, { $ifNull: ['$likes.userId', []] }] }
      : { $literal: false },
    likes: { $slice: ['$likes', -10] },
    comments: { $slice: ['$comments', -3] },
  };

  if (sortMode === 'relevance') {
    const baseMatch =
      matchConditions.length > 1 ? { $and: matchConditions } : matchConditions[0] || {};
    const pipeline = [
      { $match: baseMatch },
      { $addFields: { score: { $meta: 'textScore' } } },
    ];
    if (cursor) {
      pipeline.push({ $match: buildCursorCondition(sortMode, cursor) });
    }
    pipeline.push(
      { $sort: getSortSpec(sortMode) },
      { $limit: limit + 1 },
      { $project: { ...feedProjection, score: 1 } }
    );
    docs = await Post.aggregate(pipeline);
  } else {
    if (cursor) {
      matchConditions.push(buildCursorCondition(sortMode, cursor));
    }
    const filter =
      matchConditions.length > 1 ? { $and: matchConditions } : matchConditions[0] || {};
    docs = await Post.aggregate([
      { $match: filter },
      { $sort: getSortSpec(sortMode) },
      { $limit: limit + 1 },
      { $project: feedProjection },
    ]);
  }

  const hasMore = docs.length > limit;
  const items = hasMore ? docs.slice(0, limit) : docs;
  const last = items[items.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor({
          sort: sortMode,
          v: getCursorValueForPost(sortMode, last),
          id: last._id.toString(),
        })
      : null;

  const authorMap = await loadAuthorProfiles(items);

  return {
    posts: items.map((post) =>
      serializePost(post, authorMap, viewerId, { includeAllInteractions: false })
    ),
    pagination: {
      nextCursor,
      hasMore,
      limit,
      sort: sortMode,
    },
  };
}

export function createPostController(env) {
  const listPosts = asyncHandler(async (req, res) => {
    const result = await queryPostsFeed({
      query: req.validatedQuery,
      viewerId: req.user?._id || null,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  const getPostById = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const post = await Post.findById(postId).lean();
    if (!post) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    const authorMap = await loadAuthorProfiles([post]);

    res.status(200).json({
      success: true,
      data: {
        post: serializePost(post, authorMap, req.user?._id || null, {
          includeAllInteractions: true,
        }),
      },
    });
  });

  const createPost = asyncHandler(async (req, res) => {
    const { text } = req.validatedBody;
    const files = req.uploadedImages || [];

    if (!text && files.length === 0) {
      throw new AppError(
        400,
        'Post cannot be empty. Provide text, at least one image, or both.',
        'EMPTY_POST'
      );
    }

    const uploadedImages =
      files.length > 0
        ? await uploadMultipleImageBuffers(files, env, { subfolder: 'posts' })
        : [];

    let post;
    try {
      post = await Post.create({
        author: {
          userId: req.user._id,
          username: req.user.username,
        },
        text,
        images: uploadedImages,
        likes: [],
        likeCount: 0,
        comments: [],
        commentCount: 0,
      });
    } catch (err) {
      if (uploadedImages.length > 0) {
        await deleteCloudinaryImages(
          uploadedImages.map((img) => img.publicId),
          env
        );
      }
      throw err;
    }

    const authorMap = new Map([[req.user._id.toString(), req.user]]);

    res.status(201).json({
      success: true,
      data: {
        post: serializePost(post.toObject(), authorMap, req.user._id, {
          includeAllInteractions: true,
        }),
      },
    });
  });

  const updatePost = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const { text, removeImagePublicIds, clearImages } = req.validatedBody;
    const files = req.uploadedImages || [];

    const existing = await Post.findById(postId);
    if (!existing) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    if (existing.author.userId.toString() !== req.user._id.toString()) {
      throw new AppError(403, 'You can only edit your own posts.', 'FORBIDDEN');
    }

    const removeSet = new Set(removeImagePublicIds || []);
    const currentImages = existing.images || [];
    const keptImages = clearImages
      ? []
      : currentImages.filter((img) => !removeSet.has(img.publicId));
    const removedImages = currentImages.filter(
      (img) => clearImages || removeSet.has(img.publicId)
    );

    if (keptImages.length + files.length > env.uploads.maxImagesPerPost) {
      throw new AppError(
        400,
        `A post can contain at most ${env.uploads.maxImagesPerPost} images.`,
        'TOO_MANY_IMAGES'
      );
    }

    const nextText = text !== undefined ? text : existing.text || '';
    const hasChanges =
      text !== undefined ||
      files.length > 0 ||
      removedImages.length > 0;

    if (!hasChanges) {
      throw new AppError(400, 'Provide at least one change to update the post.', 'NO_CHANGES');
    }

    if (!nextText && keptImages.length + files.length === 0) {
      throw new AppError(
        400,
        'Post cannot be left empty. Keep text or at least one image.',
        'EMPTY_POST'
      );
    }

    const newlyUploaded =
      files.length > 0
        ? await uploadMultipleImageBuffers(files, env, { subfolder: 'posts' })
        : [];

    let updated;
    try {
      updated = await Post.findOneAndUpdate(
        { _id: postId, 'author.userId': req.user._id },
        {
          $set: {
            text: nextText,
            images: [...keptImages, ...newlyUploaded],
          },
        },
        { new: true, runValidators: true }
      ).lean();

      if (!updated) {
        if (newlyUploaded.length > 0) {
          await deleteCloudinaryImages(
            newlyUploaded.map((img) => img.publicId),
            env
          );
        }
        throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
      }
    } catch (err) {
      if (newlyUploaded.length > 0) {
        await deleteCloudinaryImages(
          newlyUploaded.map((img) => img.publicId),
          env
        );
      }
      throw err;
    }

    if (removedImages.length > 0) {
      await deleteCloudinaryImages(
        removedImages.map((img) => img.publicId),
        env
      );
    }

    const authorMap = new Map([[req.user._id.toString(), req.user]]);

    res.status(200).json({
      success: true,
      data: {
        post: serializePost(updated, authorMap, req.user._id, {
          includeAllInteractions: true,
        }),
      },
    });
  });

  const deletePost = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const existing = await Post.findById(postId).select('author.userId images.publicId').lean();
    if (!existing) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    if (existing.author.userId.toString() !== req.user._id.toString()) {
      throw new AppError(403, 'You can only delete your own posts.', 'FORBIDDEN');
    }

    const deleted = await Post.findOneAndDelete({
      _id: postId,
      'author.userId': req.user._id,
    }).lean();

    if (!deleted) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    const publicIds = (deleted.images || []).map((img) => img.publicId).filter(Boolean);
    if (publicIds.length > 0) {
      await deleteCloudinaryImages(publicIds, env);
    }

    res.status(200).json({
      success: true,
      data: {
        message: 'Post deleted successfully.',
        id: deleted._id.toString(),
      },
    });
  });

  const likePost = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const userId = req.user._id;
    const username = req.user.username;

    const updated = await Post.findOneAndUpdate(
      { _id: postId, 'likes.userId': { $ne: userId } },
      {
        $push: { likes: { userId, username, createdAt: new Date() } },
        $inc: { likeCount: 1 },
      },
      { new: true, projection: { likeCount: 1 } }
    ).lean();

    if (updated) {
      return res.status(200).json({
        success: true,
        data: {
          postId,
          liked: true,
          changed: true,
          likeCount: updated.likeCount,
        },
      });
    }

    const existing = await Post.findById(postId).select('likeCount').lean();
    if (!existing) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    return res.status(200).json({
      success: true,
      data: {
        postId,
        liked: true,
        changed: false,
        likeCount: existing.likeCount,
      },
    });
  });

  const unlikePost = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const userId = req.user._id;

    const updated = await Post.findOneAndUpdate(
      { _id: postId, 'likes.userId': userId },
      {
        $pull: { likes: { userId } },
        $inc: { likeCount: -1 },
      },
      { new: true, projection: { likeCount: 1 } }
    ).lean();

    if (updated) {
      return res.status(200).json({
        success: true,
        data: {
          postId,
          liked: false,
          changed: true,
          likeCount: updated.likeCount,
        },
      });
    }

    const existing = await Post.findById(postId).select('likeCount').lean();
    if (!existing) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    return res.status(200).json({
      success: true,
      data: {
        postId,
        liked: false,
        changed: false,
        likeCount: existing.likeCount,
      },
    });
  });

  const getPostLikes = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const { offset, limit } = req.validatedQuery;

    const post = await Post.findById(postId)
      .select({ likeCount: 1, likes: { $slice: [offset, limit] } })
      .lean();

    if (!post) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    const total = post.likeCount ?? 0;
    const likes = (post.likes || []).map(serializeLike);

    res.status(200).json({
      success: true,
      data: {
        postId,
        likeCount: total,
        likes,
        pagination: {
          offset,
          limit,
          hasMore: offset + likes.length < total,
        },
      },
    });
  });

  const getPostComments = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const { sort, cursor, limit } = req.validatedQuery;
    const postObjectId = new mongoose.Types.ObjectId(postId);

    const exists = await Post.findById(postObjectId).select('commentCount').lean();
    if (!exists) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    const pipeline = [
      { $match: { _id: postObjectId } },
      { $project: { comments: 1 } },
      { $unwind: '$comments' },
    ];

    if (cursor) {
      const decoded = decodeCursor(cursor, sort);
      const cursorDate = new Date(decoded.v);
      if (Number.isNaN(cursorDate.getTime())) {
        throw new AppError(400, 'Invalid cursor timestamp.', 'INVALID_CURSOR');
      }
      const cursorId = new mongoose.Types.ObjectId(decoded.id);
      const op = sort === 'newest' ? '$lt' : '$gt';
      pipeline.push({
        $match: {
          $or: [
            { 'comments.createdAt': { [op]: cursorDate } },
            { 'comments.createdAt': cursorDate, 'comments._id': { [op]: cursorId } },
          ],
        },
      });
    }

    const dir = sort === 'newest' ? -1 : 1;
    pipeline.push(
      { $sort: { 'comments.createdAt': dir, 'comments._id': dir } },
      { $limit: limit + 1 },
      { $replaceRoot: { newRoot: '$comments' } }
    );

    const docs = await Post.aggregate(pipeline);
    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const last = items[items.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeCursor({
            sort,
            v: last.createdAt.toISOString(),
            id: last._id.toString(),
          })
        : null;

    res.status(200).json({
      success: true,
      data: {
        postId,
        commentCount: exists.commentCount ?? 0,
        comments: items.map(serializeComment),
        pagination: {
          nextCursor,
          hasMore,
          limit,
          sort,
        },
      },
    });
  });

  const addComment = asyncHandler(async (req, res) => {
    const { postId } = req.validatedParams;
    const { text } = req.validatedBody;
    const now = new Date();
    const commentId = new mongoose.Types.ObjectId();

    const commentDoc = {
      _id: commentId,
      userId: req.user._id,
      username: req.user.username,
      text,
      createdAt: now,
      updatedAt: now,
    };

    const updated = await Post.findByIdAndUpdate(
      postId,
      {
        $push: { comments: commentDoc },
        $inc: { commentCount: 1 },
      },
      { new: true, runValidators: true, projection: { commentCount: 1 } }
    ).lean();

    if (!updated) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }

    res.status(201).json({
      success: true,
      data: {
        postId,
        comment: serializeComment(commentDoc),
        commentCount: updated.commentCount,
      },
    });
  });

  const updateComment = asyncHandler(async (req, res) => {
    const { postId, commentId } = req.validatedParams;
    const { text } = req.validatedBody;
    const commentObjectId = new mongoose.Types.ObjectId(commentId);
    const now = new Date();

    const updated = await Post.findOneAndUpdate(
      {
        _id: postId,
        comments: { $elemMatch: { _id: commentObjectId, userId: req.user._id } },
      },
      {
        $set: {
          'comments.$.text': text,
          'comments.$.updatedAt': now,
        },
      },
      {
        new: true,
        runValidators: true,
        projection: {
          comments: { $elemMatch: { _id: commentObjectId } },
          commentCount: 1,
        },
      }
    ).lean();

    if (updated && updated.comments?.length > 0) {
      return res.status(200).json({
        success: true,
        data: {
          postId,
          comment: serializeComment(updated.comments[0]),
          commentCount: updated.commentCount,
        },
      });
    }

    const post = await Post.findById(postId)
      .select({ comments: { $elemMatch: { _id: commentObjectId } } })
      .lean();

    if (!post) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }
    if (!post.comments || post.comments.length === 0) {
      throw new AppError(404, 'Comment not found.', 'COMMENT_NOT_FOUND');
    }
    throw new AppError(403, 'You can only edit your own comments.', 'FORBIDDEN');
  });

  const deleteComment = asyncHandler(async (req, res) => {
    const { postId, commentId } = req.validatedParams;
    const commentObjectId = new mongoose.Types.ObjectId(commentId);

    const updated = await Post.findOneAndUpdate(
      {
        _id: postId,
        comments: { $elemMatch: { _id: commentObjectId } },
        $or: [
          { 'author.userId': req.user._id },
          { comments: { $elemMatch: { _id: commentObjectId, userId: req.user._id } } },
        ],
      },
      {
        $pull: { comments: { _id: commentObjectId } },
        $inc: { commentCount: -1 },
      },
      { new: true, projection: { commentCount: 1 } }
    ).lean();

    if (updated) {
      return res.status(200).json({
        success: true,
        data: {
          postId,
          deletedCommentId: commentId,
          commentCount: updated.commentCount,
        },
      });
    }

    const post = await Post.findById(postId)
      .select({
        'author.userId': 1,
        comments: { $elemMatch: { _id: commentObjectId } },
      })
      .lean();

    if (!post) {
      throw new AppError(404, 'Post not found.', 'POST_NOT_FOUND');
    }
    if (!post.comments || post.comments.length === 0) {
      throw new AppError(404, 'Comment not found.', 'COMMENT_NOT_FOUND');
    }
    throw new AppError(
      403,
      'You can only delete your own comments or comments on your posts.',
      'FORBIDDEN'
    );
  });

  return {
    listPosts,
    getPostById,
    createPost,
    updatePost,
    deletePost,
    likePost,
    unlikePost,
    getPostLikes,
    getPostComments,
    addComment,
    updateComment,
    deleteComment,
  };
}
