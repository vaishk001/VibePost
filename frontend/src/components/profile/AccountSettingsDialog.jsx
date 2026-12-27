import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded';
import { userApi } from '../../api/userApi';
import { setAccessToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../../utils/errorUtils';

export function AccountSettingsDialog({ open, onClose }) {
  const { logoutAll, clearAuthState } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('security');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwFieldErrors, setPwFieldErrors] = useState({});

  // Delete account state
  const [deletePassword, setDeletePassword] = useState('');
  const [delLoading, setDelLoading] = useState(false);
  const [delError, setDelError] = useState('');

  const handleClose = () => {
    if (pwLoading || delLoading) return;
    setCurrentPassword('');
    setNewPassword('');
    setDeletePassword('');
    setPwError('');
    setDelError('');
    setPwFieldErrors({});
    onClose();
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwLoading(true);
    setPwError('');
    setPwFieldErrors({});
    try {
      const data = await userApi.changePassword({ currentPassword, newPassword });
      if (data?.accessToken) {
        setAccessToken(data.accessToken);
      }
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Password updated. Other sessions revoked.');
    } catch (err) {
      setPwFieldErrors(getFieldErrors(err));
      setPwError(getErrorMessage(err, 'Failed to change password.'));
    } finally {
      setPwLoading(false);
    }
  };

  const handleLogoutAll = async () => {
    try {
      await logoutAll();
      toast.info('Signed out from all devices.');
      handleClose();
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not revoke sessions.'));
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) return;
    setDelLoading(true);
    setDelError('');
    try {
      await userApi.deleteAccount(deletePassword);
      clearAuthState();
      queryClient.clear();
      toast.info('Your account has been permanently deleted.');
      onClose();
      navigate('/');
    } catch (err) {
      setDelError(getErrorMessage(err, 'Could not delete account. Check your password.'));
    } finally {
      setDelLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: 'var(--vp-font-display)',
          fontWeight: 700,
          pb: 0.5,
          px: 2.75,
        }}
      >
        <span>Account &amp; Security</span>
        <IconButton
          size="small"
          aria-label="Close account settings dialog"
          onClick={handleClose}
          disabled={pwLoading || delLoading}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <Tabs
        value={tab}
        onChange={(_e, next) => setTab(next)}
        sx={{ px: 2.75, borderBottom: '1px solid var(--vp-divider)' }}
      >
        <Tab value="security" label="Password & Sessions" />
        <Tab value="danger" label="Delete Account" sx={{ color: 'var(--vp-danger)' }} />
      </Tabs>

      <DialogContent sx={{ p: 2.75 }}>
        {tab === 'security' ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Box
              component="form"
              onSubmit={handlePasswordChange}
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              <Typography
                sx={{ fontFamily: 'var(--vp-font-display)', fontWeight: 700, fontSize: '0.96rem' }}
              >
                Change password
              </Typography>
              <TextField
                label="Current password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                fullWidth
                error={Boolean(pwFieldErrors.currentPassword)}
                helperText={pwFieldErrors.currentPassword}
              />
              <TextField
                label="New password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                fullWidth
                error={Boolean(pwFieldErrors.newPassword)}
                helperText={
                  pwFieldErrors.newPassword || 'At least 8 characters with a letter and a number.'
                }
              />
              {pwError && (
                <Alert severity="error" sx={{ borderRadius: '12px' }}>
                  {pwError}
                </Alert>
              )}
              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  disabled={pwLoading || !currentPassword || !newPassword}
                  startIcon={pwLoading ? <CircularProgress size={16} color="inherit" /> : null}
                >
                  {pwLoading ? 'Updating…' : 'Update password'}
                </Button>
              </Box>
            </Box>

            <Divider />

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
              <Box>
                <Typography
                  sx={{ fontFamily: 'var(--vp-font-display)', fontWeight: 700, fontSize: '0.96rem' }}
                >
                  Active sessions
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)' }}>
                  Revoke access tokens on every signed-in browser or device.
                </Typography>
              </Box>
              <Button
                variant="outlined"
                onClick={handleLogoutAll}
                startIcon={<DevicesRoundedIcon />}
                sx={{ borderColor: 'var(--vp-border-strong)', color: 'var(--vp-text-primary)' }}
              >
                Log out all
              </Button>
            </Box>
          </Box>
        ) : (
          <Box
            component="form"
            onSubmit={handleDeleteAccount}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
          >
            <Alert severity="warning" sx={{ borderRadius: '12px' }}>
              Deleting your account permanently removes your profile, all posts, photos, likes, and
              comments. This action cannot be undone.
            </Alert>
            <TextField
              label="Confirm with your password"
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required
              fullWidth
            />
            {delError && (
              <Alert severity="error" sx={{ borderRadius: '12px' }}>
                {delError}
              </Alert>
            )}
            <Box>
              <Button
                type="submit"
                variant="contained"
                disabled={delLoading || !deletePassword}
                startIcon={
                  delLoading ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <DeleteForeverRoundedIcon />
                  )
                }
                sx={{
                  backgroundColor: 'var(--vp-danger)',
                  color: '#fff',
                  '&:hover': { backgroundColor: '#be123c' },
                }}
              >
                {delLoading ? 'Deleting…' : 'Permanently delete account'}
              </Button>
            </Box>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}

