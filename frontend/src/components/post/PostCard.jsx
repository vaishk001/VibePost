import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@mui/material';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import { useAuth } from '../../context/AuthContext';
import { useComposer } from '../../context/ComposerContext';
import { useToast } from '../../context/ToastContext';
import { useDeletePost, useToggleLike } from '../../hooks/usePostMutations';
import { useRelativeTime } from '../../hooks/useRelativeTime';
import { formatCompactNumber, formatFullDateTime } from '../../utils/formatUtils';
import { UserAvatar } from '../common/UserAvatar';
import { RichText } from '../common/RichText';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { PostImageGrid } from './PostImageGrid';
import { LikedByDialog } from './LikedByDialog';
import { CommentSection } from './CommentSection';

export function PostCard({ post, isDetailView = false, onDeleted }) {
  const { user, isAuthenticated } = useAuth();
  const { openEditPost } = useComposer();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const toggleLike = useToggleLike();
  const deletePost = useDeletePost();
  const relativeTime = useRelativeTime(post.createdAt);

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [likesOpen, setLikesOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [heartPopKey, setHeartPopKey] = useState(0);

  const isOwner = Boolean(user && post.author?.userId === user.id);
  const liked = Boolean(post.isLikedByMe);
  const likeCount = post.likeCount ?? 0;
  const commentCount = post.commentCount ?? 0;

  const handleLikeClick = () => {
    if (!isAuthenticated) {
      toast.info('Sign in to like posts');
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    const nextLiked = !liked;
    if (nextLiked) setHeartPopKey((k) => k + 1);
    toggleLike.mutate({ postId: post.id, nextLiked });
  };

  const handleCopyLink = async () => {
    setMenuAnchor(null);
    const url = `${window.location.origin}/posts/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Post link copied to clipboard');
    } catch {
      toast.info(url);
    }
  };

  const handleConfirmDelete = async () => {
    setConfirmDeleteOpen(false);
    try {
      await deletePost.mutateAsync(post.id);
      if (onDeleted) onDeleted();
    } catch {
      // Optimistic hook handles rollback & error toast
    }
  };

  const likesPreview = Array.isArray(post.likes) ? post.likes : [];
  const latestLiker = likesPreview[likesPreview.length - 1];

  return (
    <Box
      component="article"
      className={`vp-card vp-anim-fade-up${isDetailView ? '' : ' vp-card-interactive'}`}
      sx={{
        p: { xs: 2, sm: 2.5 },
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
      }}
    >
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.25 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.35, minWidth: 0 }}>
          <Link to={`/u/${encodeURIComponent(post.author.username)}`}>
            <UserAvatar
              user={post.author}
              size={44}
              sx={{
                transition: 'transform 0.18s ease',
                '&:hover': { transform: 'scale(1.05)' },
              }}
            />
          </Link>

          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
              <Typography
                component={Link}
                to={`/u/${encodeURIComponent(post.author.username)}`}
                noWrap
                sx={{
                  fontFamily: 'var(--vp-font-display)',
                  fontWeight: 700,
                  fontSize: '0.96rem',
                  color: 'var(--vp-text-primary)',
                  lineHeight: 1.25,
                  '&:hover': { color: 'var(--vp-primary)' },
                }}
              >
                {post.author.displayName || post.author.username}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
              <Typography
                component={Link}
                to={`/u/${encodeURIComponent(post.author.username)}`}
                noWrap
                sx={{ fontSize: '0.82rem', color: 'var(--vp-text-tertiary)' }}
              >
                @{post.author.username}
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: 'var(--vp-text-tertiary)' }}>·</Typography>
              <Tooltip title={formatFullDateTime(post.createdAt)} placement="top">
                <Typography
                  component={Link}
                  to={`/posts/${post.id}`}
                  sx={{
                    fontSize: '0.81rem',
                    color: 'var(--vp-text-tertiary)',
                    '&:hover': { textDecoration: 'underline', color: 'var(--vp-text-secondary)' },
                  }}
                >
                  <time dateTime={post.createdAt}>{relativeTime}</time>
                </Typography>
              </Tooltip>
            </Box>
          </Box>
        </Box>

        <IconButton
          size="small"
          aria-label="Post actions"
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          sx={{ color: 'var(--vp-text-tertiary)', flexShrink: 0 }}
        >
          <MoreHorizRoundedIcon />
        </IconButton>
      </Box>

      {/* Body text */}
      {post.text && (
        <Box
          onClick={
            !isDetailView
              ? () => {
                const selection = window.getSelection?.()?.toString();
                if (!selection) navigate(`/posts/${post.id}`);
              }
              : undefined
          }
          sx={{ cursor: isDetailView ? 'default' : 'pointer' }}
        >
          <RichText text={post.text} />
        </Box>
      )}

      {/* Images */}
      {post.images?.length > 0 && <PostImageGrid images={post.images} />}

      {/* Detail view full timestamp */}
      {isDetailView && (
        <Typography sx={{ fontSize: '0.82rem', color: 'var(--vp-text-tertiary)', pt: 0.25 }}>
          Posted {formatFullDateTime(post.createdAt)}
        </Typography>
      )}

      {/* Liked by preview pill */}
      {likeCount > 0 && (
        <Box
          component="button"
          type="button"
          onClick={() => setLikesOpen(true)}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.9,
            border: 0,
            background: 'transparent',
            p: 0,
            width: 'fit-content',
            cursor: 'pointer',
            color: 'var(--vp-text-secondary)',
            fontSize: '0.82rem',
            fontWeight: 500,
            '&:hover': { color: 'var(--vp-text-primary)' },
          }}
        >
          {likesPreview.length > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {likesPreview.slice(-3).map((like, idx) => (
                <UserAvatar
                  key={like.userId}
                  user={{ username: like.username }}
                  size={20}
                  sx={{
                    ml: idx > 0 ? '-6px' : 0,
                    border: '2px solid var(--vp-surface)',
                    fontSize: '0.52rem',
                  }}
                />
              ))}
            </Box>
          )}
          <span>
            Liked by{' '}
            <strong style={{ fontWeight: 700 }}>
              {latestLiker ? `@${latestLiker.username}` : `${formatCompactNumber(likeCount)}`}
            </strong>
            {latestLiker && likeCount > 1
              ? ` and ${formatCompactNumber(likeCount - 1)} ${likeCount - 1 === 1 ? 'other' : 'others'}`
              : ''}
          </span>
        </Box>
      )}

      {/* Engagement bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          pt: 1.15,
          borderTop: '1px solid var(--vp-divider)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {/* Like button */}
          <Box sx={{ display: 'inline-flex', alignItems: 'center' }}>
            <Box
              component="button"
              type="button"
              onClick={handleLikeClick}
              aria-label={liked ? 'Unlike post' : 'Like post'}
              aria-pressed={liked}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                border: 0,
                borderRadius: '9999px',
                px: 1.35,
                py: 0.7,
                cursor: 'pointer',
                backgroundColor: liked ? 'var(--vp-accent-rose-soft)' : 'transparent',
                color: liked ? 'var(--vp-accent-rose)' : 'var(--vp-text-secondary)',
                fontSize: '0.86rem',
                fontWeight: 600,
                transition: 'all 0.16s var(--vp-ease)',
                '&:hover': {
                  backgroundColor: 'var(--vp-accent-rose-soft)',
                  color: 'var(--vp-accent-rose)',
                },
                '&:active': { transform: 'scale(0.94)' },
              }}
            >
              <Box
                key={heartPopKey}
                className={heartPopKey > 0 && liked ? 'vp-heart-pop' : ''}
                sx={{ display: 'flex', alignItems: 'center' }}
              >
                {liked ? (
                  <FavoriteRoundedIcon sx={{ fontSize: 19 }} />
                ) : (
                  <FavoriteBorderRoundedIcon sx={{ fontSize: 19 }} />
                )}
              </Box>
              <span>{likeCount > 0 ? formatCompactNumber(likeCount) : 'Like'}</span>
            </Box>
          </Box>

          {/* Comment toggle / link */}
          <Box
            component="button"
            type="button"
            onClick={() => {
              if (isDetailView) {
                const input = document.querySelector('input[aria-label="Write a comment"]');
                input?.focus();
              } else {
                setCommentsOpen((prev) => !prev);
              }
            }}
            aria-label="Toggle comments"
            aria-expanded={!isDetailView ? commentsOpen : undefined}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              border: 0,
              borderRadius: '9999px',
              px: 1.35,
              py: 0.7,
              cursor: 'pointer',
              backgroundColor: commentsOpen ? 'var(--vp-primary-soft)' : 'transparent',
              color: commentsOpen ? 'var(--vp-primary)' : 'var(--vp-text-secondary)',
              fontSize: '0.86rem',
              fontWeight: 600,
              transition: 'all 0.16s var(--vp-ease)',
              '&:hover': {
                backgroundColor: 'var(--vp-primary-soft)',
                color: 'var(--vp-primary)',
              },
              '&:active': { transform: 'scale(0.94)' },
            }}
          >
            <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 18 }} />
            <span>{commentCount > 0 ? formatCompactNumber(commentCount) : 'Comment'}</span>
          </Box>
        </Box>

        <Tooltip title="Copy post link">
          <IconButton
            size="small"
            onClick={handleCopyLink}
            aria-label="Share post link"
            sx={{
              color: 'var(--vp-text-tertiary)',
              '&:hover': {
                color: 'var(--vp-primary)',
                backgroundColor: 'var(--vp-primary-soft)',
              },
            }}
          >
            <ShareOutlinedIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Expandable inline comment preview on Feed/Explore/Profile */}
      {!isDetailView && commentsOpen && <CommentSection post={post} mode="inline" />}

      {/* Overflow menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {!isDetailView && (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              navigate(`/posts/${post.id}`);
            }}
          >
            <ListItemIcon sx={{ minWidth: 28 }}>
              <OpenInNewRoundedIcon fontSize="small" />
            </ListItemIcon>
            Open post
          </MenuItem>
        )}
        <MenuItem onClick={handleCopyLink}>
          <ListItemIcon sx={{ minWidth: 28 }}>
            <ContentCopyRoundedIcon fontSize="small" />
          </ListItemIcon>
          Copy link
        </MenuItem>
        {isOwner && (
          <>
            <Divider sx={{ my: 0.5 }} />
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                openEditPost(post);
              }}
            >
              <ListItemIcon sx={{ minWidth: 28 }}>
                <EditOutlinedIcon fontSize="small" />
              </ListItemIcon>
              Edit post
            </MenuItem>
            <MenuItem
              sx={{ color: 'var(--vp-danger)' }}
              onClick={() => {
                setMenuAnchor(null);
                setConfirmDeleteOpen(true);
              }}
            >
              <ListItemIcon sx={{ minWidth: 28, color: 'inherit' }}>
                <DeleteOutlineRoundedIcon fontSize="small" />
              </ListItemIcon>
              Delete post
            </MenuItem>
          </>
        )}
      </Menu>

      <LikedByDialog postId={post.id} open={likesOpen} onClose={() => setLikesOpen(false)} />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete post?"
        description="This post and any attached photos will be permanently deleted. This cannot be undone."
        confirmLabel="Delete post"
        destructive
        onConfirm={handleConfirmDelete}
        onClose={() => setConfirmDeleteOpen(false)}
      />
    </Box>
  );
}

