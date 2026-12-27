import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  LinearProgress,
  Tooltip,
  Typography,
} from '@mui/material';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import SentimentSatisfiedAltRoundedIcon from '@mui/icons-material/SentimentSatisfiedAltRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import { APP_CONFIG } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useCreatePost } from '../../hooks/usePostMutations';
import { createImagePreviews, revokeImagePreviews, validateImageFiles } from '../../utils/fileUtils';
import { formatFileSize } from '../../utils/formatUtils';
import { getErrorMessage } from '../../utils/errorUtils';
import { UserAvatar } from '../common/UserAvatar';
import { EmojiPickerPopover } from '../common/EmojiPickerPopover';

export function PostComposer({
  autoFocus = false,
  inDialog = false,
  onSuccess,
  placeholder = "What's on your mind? Share a thought, link, or moment…",
}) {
  const { user } = useAuth();
  const createPostMutation = useCreatePost();

  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [emojiAnchor, setEmojiAnchor] = useState(null);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const imagesRef = useRef(images);
  imagesRef.current = images;

  useEffect(() => {
    return () => {
      revokeImagePreviews(imagesRef.current);
    };
  }, []);

  const remainingSlots = APP_CONFIG.maxImagesPerPost - images.length;
  const charCount = text.length;
  const charRatio = Math.min(1, charCount / APP_CONFIG.maxPostTextLength);
  const isNearLimit = charCount >= APP_CONFIG.maxPostTextLength - 200;
  const isOverLimit = charCount > APP_CONFIG.maxPostTextLength;
  const canSubmit =
    (text.trim().length > 0 || images.length > 0) &&
    !isOverLimit &&
    !createPostMutation.isPending;

  const addFiles = (fileList) => {
    setErrorMsg('');
    const { accepted, errors } = validateImageFiles(fileList, images.length);
    if (errors.length > 0) {
      setErrorMsg(errors[0]);
    }
    if (accepted.length > 0) {
      setImages((prev) => [...prev, ...createImagePreviews(accepted)]);
    }
  };

  const removeImage = (id) => {
    setImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeImagePreviews([target]);
      return prev.filter((item) => item.id !== id);
    });
    setErrorMsg('');
  };

  const handleEmojiSelect = (emoji) => {
    const el = textareaRef.current;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = text.slice(0, start) + emoji + text.slice(end);
      setText(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + emoji.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      setText((prev) => prev + emoji);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!canSubmit) return;
    setErrorMsg('');

    const hasFiles = images.length > 0;
    if (hasFiles) setUploadProgress(0);

    try {
      await createPostMutation.mutateAsync({
        text,
        files: images.map((item) => item.file),
        onUploadProgress: hasFiles ? (pct) => setUploadProgress(pct) : undefined,
      });
      revokeImagePreviews(images);
      setText('');
      setImages([]);
      setUploadProgress(null);
      if (onSuccess) onSuccess();
    } catch (err) {
      setUploadProgress(null);
      setErrorMsg(getErrorMessage(err, 'Failed to publish post. Please try again.'));
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      onDragOver={(e) => {
        if (!e.dataTransfer?.types?.includes('Files')) return;
        e.preventDefault();
        if (!isDragging) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsDragging(false);
        }
      }}
      onDrop={(e) => {
        if (!e.dataTransfer?.files?.length) {
          setIsDragging(false);
          return;
        }
        handleDrop(e);
      }}
      className={`${inDialog ? '' : 'vp-card '}vp-composer-dropzone${isDragging ? ' is-dragging' : ''}`}
      sx={{
        p: inDialog ? 0 : { xs: 2, sm: 2.5 },
        mb: inDialog ? 0 : 2.25,
      }}
    >
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
        <UserAvatar user={user} size={42} sx={{ mt: 0.25 }} />

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component="textarea"
            ref={textareaRef}
            autoFocus={autoFocus}
            rows={inDialog ? 4 : 2}
            value={text}
            maxLength={APP_CONFIG.maxPostTextLength + 50}
            onChange={(e) => {
              setText(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
                handleSubmit();
              }
            }}
            placeholder={placeholder}
            aria-label="Create a post"
            sx={{
              width: '100%',
              resize: 'none',
              border: 0,
              outline: 'none',
              background: 'transparent',
              color: 'var(--vp-text-primary)',
              fontSize: '1rem',
              lineHeight: 1.56,
              padding: '6px 2px',
              minHeight: inDialog ? 110 : 58,
              maxHeight: 320,
              overflowY: 'auto',
              fontFamily: 'var(--vp-font-body)',
              '&::placeholder': {
                color: 'var(--vp-text-tertiary)',
              },
            }}
          />

          {/* Drag indicator */}
          {isDragging && (
            <Box
              sx={{
                mb: 1.5,
                py: 2,
                borderRadius: '14px',
                border: '1.5px dashed var(--vp-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                color: 'var(--vp-primary)',
                fontWeight: 600,
                fontSize: '0.88rem',
              }}
            >
              <CloudUploadOutlinedIcon />
              Drop up to {remainingSlots} image{remainingSlots === 1 ? '' : 's'} here
            </Box>
          )}

          {/* Image preview grid */}
          {images.length > 0 && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns:
                  images.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))',
                gap: 1,
                mt: 1,
                mb: 1.5,
              }}
            >
              {images.map((item) => (
                <Box
                  key={item.id}
                  className="vp-anim-scale-in"
                  sx={{
                    position: 'relative',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    border: '1px solid var(--vp-border)',
                    backgroundColor: 'var(--vp-surface-muted)',
                    aspectRatio: images.length === 1 ? '16 / 9' : '4 / 3',
                    maxHeight: images.length === 1 ? 300 : 180,
                  }}
                >
                  <Box
                    component="img"
                    src={item.previewUrl}
                    alt={item.file.name}
                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <Box
                    sx={{
                      position: 'absolute',
                      left: 8,
                      bottom: 8,
                      px: 1,
                      py: 0.25,
                      borderRadius: '9999px',
                      backgroundColor: 'rgba(15, 23, 42, 0.68)',
                      color: '#fff',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      backdropFilter: 'blur(6px)',
                    }}
                  >
                    {formatFileSize(item.file.size)}
                  </Box>
                  <IconButton
                    size="small"
                    aria-label={`Remove ${item.file.name}`}
                    disabled={createPostMutation.isPending}
                    onClick={() => removeImage(item.id)}
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      width: 28,
                      height: 28,
                      bgcolor: 'rgba(15, 23, 42, 0.72)',
                      color: '#fff',
                      backdropFilter: 'blur(6px)',
                      '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.92)' },
                    }}
                  >
                    <CloseRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Box>
              ))}
            </Box>
          )}

          {/* Upload progress bar */}
          {createPostMutation.isPending && uploadProgress !== null && (
            <Box sx={{ my: 1.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.6 }}>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--vp-primary)' }}>
                  {uploadProgress < 100 ? 'Uploading media…' : 'Finalizing post…'}
                </Typography>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--vp-text-secondary)' }}>
                  {uploadProgress}%
                </Typography>
              </Box>
              <LinearProgress
                variant={uploadProgress < 100 ? 'determinate' : 'indeterminate'}
                value={uploadProgress}
                sx={{
                  height: 6,
                  borderRadius: 9999,
                  backgroundColor: 'var(--vp-primary-soft)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 9999,
                    background: 'var(--vp-accent-gradient)',
                  },
                }}
              />
            </Box>
          )}

          {errorMsg && (
            <Alert severity="error" sx={{ my: 1.25, borderRadius: '12px', py: 0.5 }}>
              {errorMsg}
            </Alert>
          )}

          {/* Toolbar */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              pt: 1.25,
              mt: 0.75,
              borderTop: '1px solid var(--vp-divider)',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files?.length) addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <Tooltip title={remainingSlots > 0 ? `Add images (${remainingSlots} left)` : 'Max 4 images reached'}>
                <span>
                  <IconButton
                    size="small"
                    aria-label="Add images"
                    disabled={remainingSlots <= 0 || createPostMutation.isPending}
                    onClick={() => fileInputRef.current?.click()}
                    sx={{
                      color: 'var(--vp-primary)',
                      backgroundColor: 'var(--vp-primary-soft)',
                      '&:hover': { backgroundColor: 'var(--vp-primary-soft-hover)' },
                      width: 36,
                      height: 36,
                    }}
                  >
                    <ImageOutlinedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>

              <Tooltip title="Add emoji">
                <IconButton
                  size="small"
                  aria-label="Open emoji picker"
                  disabled={createPostMutation.isPending}
                  onClick={(e) => setEmojiAnchor(e.currentTarget)}
                  sx={{
                    color: 'var(--vp-text-secondary)',
                    width: 36,
                    height: 36,
                    '&:hover': {
                      color: 'var(--vp-primary)',
                      backgroundColor: 'var(--vp-primary-soft)',
                    },
                  }}
                >
                  <SentimentSatisfiedAltRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              {images.length > 0 && (
                <Typography sx={{ ml: 0.75, fontSize: '0.78rem', fontWeight: 600, color: 'var(--vp-text-tertiary)' }}>
                  {images.length}/{APP_CONFIG.maxImagesPerPost}
                </Typography>
              )}
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              {charCount > 0 && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <CircularProgress
                    variant="determinate"
                    value={charRatio * 100}
                    size={22}
                    thickness={4.5}
                    sx={{
                      color: isOverLimit
                        ? 'var(--vp-danger)'
                        : isNearLimit
                          ? 'var(--vp-warning)'
                          : 'var(--vp-primary)',
                    }}
                  />
                  {isNearLimit && (
                    <Typography
                      sx={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        color: isOverLimit ? 'var(--vp-danger)' : 'var(--vp-warning)',
                      }}
                    >
                      {APP_CONFIG.maxPostTextLength - charCount}
                    </Typography>
                  )}
                </Box>
              )}

              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={!canSubmit}
                endIcon={
                  createPostMutation.isPending ? (
                    <CircularProgress size={15} color="inherit" />
                  ) : (
                    <SendRoundedIcon sx={{ fontSize: '16px !important' }} />
                  )
                }
                sx={{ px: 2.25, py: 0.8, fontSize: '0.88rem' }}
              >
                {createPostMutation.isPending ? 'Posting…' : 'Post'}
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>

      <EmojiPickerPopover
        anchorEl={emojiAnchor}
        open={Boolean(emojiAnchor)}
        onClose={() => setEmojiAnchor(null)}
        onSelect={handleEmojiSelect}
      />
    </Box>
  );
}

