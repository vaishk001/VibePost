import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@mui/material';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { APP_CONFIG } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useDeleteComment, useUpdateComment } from '../../hooks/usePostMutations';
import { useRelativeTime } from '../../hooks/useRelativeTime';
import { formatFullDateTime } from '../../utils/formatUtils';
import { UserAvatar } from '../common/UserAvatar';
import { RichText } from '../common/RichText';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function CommentItem({ comment, postId, postAuthorId }) {
  const { user } = useAuth();
  const updateComment = useUpdateComment();
  const deleteComment = useDeleteComment();
  const relativeTime = useRelativeTime(comment.createdAt);

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const isCommentOwner = Boolean(user && user.id === comment.userId);
  const isPostOwner = Boolean(user && user.id === postAuthorId);
  const canDelete = isCommentOwner || isPostOwner;
  const isEdited =
    comment.updatedAt &&
    comment.createdAt &&
    new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 1500;

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (trimmed === comment.text.trim()) {
      setIsEditing(false);
      return;
    }
    setIsEditing(false);
    try {
      await updateComment.mutateAsync({ postId, commentId: comment.id, text: trimmed });
    } catch {
      // Optimistic hook rolls back and shows error toast
    }
  };

  const handleConfirmDelete = async () => {
    setConfirmDeleteOpen(false);
    try {
      await deleteComment.mutateAsync({ postId, commentId: comment.id });
    } catch {
      // Rolled back by hook
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        gap: 1.25,
        alignItems: 'flex-start',
        opacity: comment._optimistic ? 0.68 : 1,
        transition: 'opacity 0.2s ease',
      }}
    >
      <Link to={`/u/${encodeURIComponent(comment.username)}`}>
        <UserAvatar user={{ username: comment.username }} size={32} sx={{ mt: 0.2 }} />
      </Link>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        {isEditing ? (
          <Box component="form" onSubmit={handleSaveEdit}>
            <Box
              component="textarea"
              rows={2}
              autoFocus
              value={draft}
              maxLength={APP_CONFIG.maxCommentLength}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setDraft(comment.text);
                  setIsEditing(false);
                }
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && draft.trim()) {
                  handleSaveEdit(e);
                }
              }}
              sx={{
                width: '100%',
                borderRadius: '12px',
                border: '1px solid var(--vp-primary)',
                backgroundColor: 'var(--vp-surface)',
                color: 'var(--vp-text-primary)',
                p: 1.25,
                fontSize: '0.88rem',
                lineHeight: 1.48,
                resize: 'vertical',
                outline: 'none',
                fontFamily: 'var(--vp-font-body)',
              }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 0.75 }}>
              <Button
                size="small"
                color="inherit"
                onClick={() => {
                  setDraft(comment.text);
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="small"
                variant="contained"
                color="primary"
                disabled={!draft.trim()}
              >
                Save
              </Button>
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              px: 1.5,
              py: 1,
              borderRadius: '14px',
              backgroundColor: 'var(--vp-surface-muted)',
              border: '1px solid var(--vp-border)',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.25 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0, flexWrap: 'wrap' }}>
                <Typography
                  component={Link}
                  to={`/u/${encodeURIComponent(comment.username)}`}
                  noWrap
                  sx={{
                    fontFamily: 'var(--vp-font-display)',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    color: 'var(--vp-text-primary)',
                    '&:hover': { color: 'var(--vp-primary)' },
                  }}
                >
                  @{comment.username}
                </Typography>
                {comment.userId === postAuthorId && (
                  <Typography
                    component="span"
                    sx={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      px: 0.7,
                      py: 0.1,
                      borderRadius: '9999px',
                      bgcolor: 'var(--vp-primary-soft)',
                      color: 'var(--vp-primary)',
                    }}
                  >
                    Author
                  </Typography>
                )}
                <Tooltip title={formatFullDateTime(comment.createdAt)}>
                  <Typography sx={{ fontSize: '0.73rem', color: 'var(--vp-text-tertiary)' }}>
                    {comment._optimistic ? 'Sending…' : relativeTime}
                    {isEdited && !comment._optimistic ? ' · edited' : ''}
                  </Typography>
                </Tooltip>
              </Box>

              {(isCommentOwner || canDelete) && !comment._optimistic && (
                <IconButton
                  size="small"
                  aria-label="Comment options"
                  onClick={(e) => setMenuAnchor(e.currentTarget)}
                  sx={{ p: 0.25, color: 'var(--vp-text-tertiary)' }}
                >
                  <MoreHorizRoundedIcon sx={{ fontSize: 17 }} />
                </IconButton>
              )}
            </Box>

            <RichText
              text={comment.text}
              className="vp-rich-text"
              stopPropagation
            />
          </Box>
        )}
      </Box>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {isCommentOwner && (
          <MenuItem
            onClick={() => {
              setMenuAnchor(null);
              setDraft(comment.text);
              setIsEditing(true);
            }}
          >
            <ListItemIcon sx={{ minWidth: 28 }}>
              <EditOutlinedIcon fontSize="small" />
            </ListItemIcon>
            Edit comment
          </MenuItem>
        )}
        {canDelete && (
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
            Delete comment
          </MenuItem>
        )}
      </Menu>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete comment?"
        description="This comment will be permanently removed from the post."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onClose={() => setConfirmDeleteOpen(false)}
      />
    </Box>
  );
}

