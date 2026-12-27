import { Post } from '../models/Post.js';

export async function syncUsernameAcrossPosts(userId, newUsername) {
  await Promise.all([
    Post.updateMany(
      { 'author.userId': userId },
      { $set: { 'author.username': newUsername } }
    ),
    Post.updateMany(
      { 'likes.userId': userId },
      { $set: { 'likes.$[like].username': newUsername } },
      { arrayFilters: [{ 'like.userId': userId }] }
    ),
    Post.updateMany(
      { 'comments.userId': userId },
      { $set: { 'comments.$[comment].username': newUsername } },
      { arrayFilters: [{ 'comment.userId': userId }] }
    ),
  ]);
}

export async function removeUserInteractionsFromPosts(userId) {
  await Promise.all([
    Post.updateMany(
      { 'likes.userId': userId },
      [
        {
          $set: {
            likes: {
              $filter: {
                input: '$likes',
                as: 'l',
                cond: { $ne: ['$$l.userId', userId] },
              },
            },
          },
        },
        {
          $set: {
            likeCount: { $size: '$likes' },
          },
        },
      ]
    ),
    Post.updateMany(
      { 'comments.userId': userId },
      [
        {
          $set: {
            comments: {
              $filter: {
                input: '$comments',
                as: 'c',
                cond: { $ne: ['$$c.userId', userId] },
              },
            },
          },
        },
        {
          $set: {
            commentCount: { $size: '$comments' },
          },
        },
      ]
    ),
  ]);
}

