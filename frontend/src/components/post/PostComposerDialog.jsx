import { Box, Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useComposer } from '../../context/ComposerContext';
import { PostComposer } from './PostComposer';

export function PostComposerDialog() {
  const { isComposeOpen, closeCompose } = useComposer();

  return (
    <Dialog
      open={isComposeOpen}
      onClose={closeCompose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="vp-compose-dialog-title"
    >
      <DialogTitle
        id="vp-compose-dialog-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: 'var(--vp-font-display)',
          fontWeight: 700,
          fontSize: '1.08rem',
          borderBottom: '1px solid var(--vp-divider)',
          py: 1.75,
          px: 2.75,
        }}
      >
        <span>Create Post</span>
        <IconButton size="small" onClick={closeCompose} aria-label="Close composer">
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 2.75, pt: '22px !important' }}>
        <Box>
          <PostComposer autoFocus inDialog onSuccess={closeCompose} />
        </Box>
      </DialogContent>
    </Dialog>
  );
}

