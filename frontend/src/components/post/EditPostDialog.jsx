import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import SentimentSatisfiedAltRoundedIcon from '@mui/icons-material/SentimentSatisfiedAltRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { APP_CONFIG } from '../../config/env';
import { useComposer } from '../../context/ComposerContext';
import { useUpdatePost } from '../../hooks/usePostMutations';
import { createImagePreviews, revokeImagePreviews, validateImageFiles } from '../../utils/fileUtils';
import { getErrorMessage } from '../../utils/errorUtils';
import { EmojiPickerPopover } from '../common/EmojiPickerPopover';

export function EditPostDialog() {
  const { editingPost, closeEditPost } = useComposer();
  const updatePostMutation = useUpdatePost();

  const [text, setText] = useState('');
  const [keptImages, setKeptImages] = useState([]);
  const [removedIds, setRemovedIds] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [emojiAnchor, setEmojiAnchor] = useState(null);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const newImagesRef = useRef(newImages);
  newImagesRef.current = newImages;

  useEffect(() => {
    if (editingPost) {
      setText(editingPost.text || '');
      setKeptImages(editingPost.images || []);
      setRemovedIds([]);
      setNewImages([]);
      setUploadProgress(null);
      setErrorMsg('');
    }
    return () => {
      revokeImagePreviews(newImagesRef.current);
    };
  }, [editingPost]);

  const totalImages = keptImages.length + newImages.length;
  const remainingSlots = APP_CONFIG.maxImagesPerPost - totalImages;
  const hasContent = text.trim().length > 0 || totalImages > 0;
  const hasChanges =
    Boolean(editingPost) &&
    (text.trim() !== (editingPost.text || '').trim() ||
      removedIds.length > 0 ||
      newImages.length > 0);
  const canSave = hasContent && hasChanges && !updatePostMutation.isPending;

  const handleRemoveExisting = (publicId) => {
    setKeptImages((prev) => prev.filter((img) => img.publicId !== publicId));
    setRemovedIds((prev) => [...prev, publicId]);
    setErrorMsg('');
  };

  const handleRemoveNew = (id) => {
    setNewImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeImagePreviews([target]);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleAddFiles = (fileList) => {
    setErrorMsg('');
    const { accepted, errors } = validateImageFiles(fileList, totalImages);
    if (errors.length > 0) setErrorMsg(errors[0]);
    if (accepted.length > 0) {
      setNewImages((prev) => [...prev, ...createImagePreviews(accepted)]);
    }
  };

  const handleEmojiSelect = (emoji) => {
    const el = textareaRef.current;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      setText(text.slice(0, start) + emoji + text.slice(end));
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + emoji.length, start + emoji.length);
      });
    } else {
      setText((prev) => prev + emoji);
    }
  };

  const handleClose = () => {
    if (updatePostMutation.isPending) return;
    revokeImagePreviews(newImages);
    closeEditPost();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canSave || !editingPost) return;
    setErrorMsg('');
    const uploading = newImages.length > 0;
    if (uploading) setUploadProgress(0);

    try {
      await updatePostMutation.mutateAsync({
        postId: editingPost.id,
        text,
        files: newImages.map((item) => item.file),
        removeImagePublicIds: removedIds,
        onUploadProgress: uploading ? (pct) => setUploadProgress(pct) : undefined,
      });
      revokeImagePreviews(newImages);
      closeEditPost();
    } catch (err) {
      setUploadProgress(null);
      setErrorMsg(getErrorMessage(err, 'Could not update post.'));
    }
  };

  return (
    <Dialog open={Boolean(editingPost)} onClose={handleClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSave}>
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontFamily: 'var(--vp-font-display)',
            fontWeight: 700,
            borderBottom: '1px solid var(--vp-divider)',
            py: 1.75,
            px: 2.75,
          }}
        >
          <span>Edit Post</span>
          <IconButton
            size="small"
            aria-label="Close edit post dialog"
            onClick={handleClose}
            disabled={updatePostMutation.isPending}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ p: 2.75, pt: '20px !important' }}>
          <Box
            component="textarea"
            ref={textareaRef}
            rows={4}
            value={text}
            maxLength={APP_CONFIG.maxPostTextLength}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your update…"
            aria-label="Edit post text"
            sx={{
              width: '100%',
              resize: 'vertical',
              borderRadius: '14px',
              border: '1px solid var(--vp-border-strong)',
              backgroundColor: 'var(--vp-surface-muted)',
              color: 'var(--vp-text-primary)',
              p: 1.75,
              fontSize: '0.96rem',
              lineHeight: 1.55,
              fontFamily: 'var(--vp-font-body)',
              outline: 'none',
              '&:focus': {
                borderColor: 'var(--vp-primary)',
                backgroundColor: 'var(--vp-surface)',
              },
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files?.length) handleAddFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <Button
                size="small"
                variant="outlined"
                disabled={remainingSlots <= 0 || updatePostMutation.isPending}
                startIcon={<ImageOutlinedIcon fontSize="small" />}
                onClick={() => fileInputRef.current?.click()}
                sx={{ borderColor: 'var(--vp-border-strong)', color: 'var(--vp-text-secondary)' }}
              >
                Add photo ({remainingSlots} left)
              </Button>
              <IconButton
                size="small"
                aria-label="Open emoji picker"
                onClick={(e) => setEmojiAnchor(e.currentTarget)}
                sx={{ color: 'var(--vp-text-secondary)' }}
              >
                <SentimentSatisfiedAltRoundedIcon fontSize="small" />
              </IconButton>
            </Box>

            <Typography sx={{ fontSize: '0.76rem', color: 'var(--vp-text-tertiary)' }}>
              {text.length}/{APP_CONFIG.maxPostTextLength}
            </Typography>
          </Box>

          {(keptImages.length > 0 || newImages.length > 0) && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 1.25,
                mt: 2,
              }}
            >
              {keptImages.map((img) => (
                <Box
                  key={img.publicId}
                  sx={{
                    position: 'relative',
                    aspectRatio: '16 / 10',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    border: '1px solid var(--vp-border)',
                  }}
                >
                  <Box
                    component="img"
                    src={img.url}
                    alt="Existing attachment"
                    sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <IconButton
                    size="small"
                    aria-label="Remove existing image"
                    disabled={updatePostMutation.isPending}
                    onClick={() => handleRemoveExisting(img.publicId)}
                    sx={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      bgcolor: 'rgba(15, 23, 42, 0.72)',
                      color: '#fff',
                      '&:hover': { bgcolor: 'var(--vp-danger)' },
                    }}
                  >
                    <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>
              ))}

              {newImages.map((item) => (
                <Box
                  key={item.id}
                  sx={{
                    position: 'relative',
                    aspectRatio: '16 / 10',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    border: '2px solid var(--vp-primary)',
                  }}
                >
                  <Box
                    component="img"
                    src={item.previewUrl}
                    alt="New attachment preview"
                    sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <Typography
                    sx={{
                      position: 'absolute',
                      left: 6,
                      bottom: 6,
                      px: 0.9,
                      py: 0.2,
                      borderRadius: '9999px',
                      bgcolor: 'var(--vp-primary)',
                      color: '#fff',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                    }}
                  >
                    New
                  </Typography>
                  <IconButton
                    size="small"
                    aria-label="Remove new image"
                    disabled={updatePostMutation.isPending}
                    onClick={() => handleRemoveNew(item.id)}
                    sx={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      bgcolor: 'rgba(15, 23, 42, 0.72)',
                      color: '#fff',
                      '&:hover': { bgcolor: 'var(--vp-danger)' },
                    }}
                  >
                    <CloseRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>
              ))}
            </Box>
          )}

          {updatePostMutation.isPending && uploadProgress !== null && (
            <Box sx={{ mt: 2 }}>
              <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--vp-primary)', mb: 0.5 }}>
                Uploading changes… {uploadProgress}%
              </Typography>
              <LinearProgress
                variant={uploadProgress < 100 ? 'determinate' : 'indeterminate'}
                value={uploadProgress}
                sx={{ height: 6, borderRadius: 9999 }}
              />
            </Box>
          )}

          {errorMsg && (
            <Alert severity="error" sx={{ mt: 2, borderRadius: '12px' }}>
              {errorMsg}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 2.75, pb: 2.25, borderTop: '1px solid var(--vp-divider)', pt: 1.75 }}>
          <Button onClick={handleClose} disabled={updatePostMutation.isPending} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={!canSave}
            startIcon={updatePostMutation.isPending ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {updatePostMutation.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </DialogActions>
      </form>

      <EmojiPickerPopover
        anchorEl={emojiAnchor}
        open={Boolean(emojiAnchor)}
        onClose={() => setEmojiAnchor(null)}
        onSelect={handleEmojiSelect}
      />
    </Dialog>
  );
}

