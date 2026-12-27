import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
  TextField,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { APP_CONFIG } from '../../config/env';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../../utils/errorUtils';

export function EditProfileDialog({ open, onClose, onUsernameChanged }) {
  const { user, updateCurrentUser } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (open && user) {
      setDisplayName(user.displayName || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
      setErrorMsg('');
      setFieldErrors({});
    }
  }, [open, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;

    const payload = {};
    const cleanName = displayName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanBio = bio.trim();

    if (cleanName !== (user.displayName || '')) payload.displayName = cleanName;
    if (cleanUsername !== user.username) payload.username = cleanUsername;
    if (cleanBio !== (user.bio || '')) payload.bio = cleanBio;

    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setFieldErrors({});

    const oldUsername = user.username;

    try {
      const data = await userApi.updateProfile(payload);
      if (data?.user) {
        updateCurrentUser(data.user);
        queryClient.invalidateQueries({ queryKey: ['user', oldUsername] });
        queryClient.invalidateQueries({ queryKey: ['user', data.user.username] });
        queryClient.invalidateQueries({ queryKey: ['posts'] });
        queryClient.invalidateQueries({ queryKey: ['users'] });
        toast.success('Profile updated');
        onClose();
        if (payload.username && data.user.username !== oldUsername && onUsernameChanged) {
          onUsernameChanged(data.user.username);
        }
      }
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setErrorMsg(getErrorMessage(err, 'Could not save profile changes.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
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
          <span>Edit Profile</span>
          <IconButton
            size="small"
            aria-label="Close edit profile dialog"
            onClick={onClose}
            disabled={saving}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ p: 2.75, pt: '22px !important', display: 'flex', flexDirection: 'column', gap: 2.25 }}>
          <TextField
            label="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            inputProps={{ maxLength: APP_CONFIG.maxDisplayNameLength }}
            error={Boolean(fieldErrors.displayName)}
            helperText={
              fieldErrors.displayName || `${displayName.length}/${APP_CONFIG.maxDisplayNameLength}`
            }
            fullWidth
          />

          <TextField
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            inputProps={{ maxLength: 30 }}
            error={Boolean(fieldErrors.username)}
            helperText={
              fieldErrors.username ||
              'Lowercase letters, numbers, and underscores. Syncs across all your posts.'
            }
            fullWidth
          />

          <Box>
            <TextField
              label="Bio"
              multiline
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              inputProps={{ maxLength: APP_CONFIG.maxBioLength }}
              error={Boolean(fieldErrors.bio)}
              helperText={fieldErrors.bio}
              placeholder="Tell the community a bit about you…"
              fullWidth
            />
            <Typography
              sx={{
                mt: 0.5,
                textAlign: 'right',
                fontSize: '0.75rem',
                color: 'var(--vp-text-tertiary)',
              }}
            >
              {bio.length}/{APP_CONFIG.maxBioLength}
            </Typography>
          </Box>

          {errorMsg && (
            <Alert severity="error" sx={{ borderRadius: '12px' }}>
              {errorMsg}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 2.75, pb: 2.5, borderTop: '1px solid var(--vp-divider)', pt: 1.75 }}>
          <Button onClick={onClose} disabled={saving} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

