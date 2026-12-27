import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorUtils';
import { AuthShell } from '../components/auth/AuthShell';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setErrorMsg('Please enter your email or username and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const user = await login({ identifier: identifier.trim(), password });
      toast.success(`Welcome back, ${user.displayName || user.username}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h4"
          sx={{
            fontFamily: 'var(--vp-font-display)',
            fontWeight: 800,
            fontSize: '1.65rem',
            letterSpacing: '-0.03em',
            mb: 0.75,
          }}
        >
          Welcome back
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)' }}>
          Sign in with your email or username to continue.
        </Typography>
      </Box>

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}
      >
        <TextField
          label="Email or username"
          autoComplete="username"
          value={identifier}
          onChange={(e) => {
            setIdentifier(e.target.value);
            if (errorMsg) setErrorMsg('');
          }}
          required
          fullWidth
          autoFocus
        />

        <TextField
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errorMsg) setErrorMsg('');
          }}
          required
          fullWidth
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    edge="end"
                  >
                    {showPassword ? (
                      <VisibilityOffOutlinedIcon fontSize="small" />
                    ) : (
                      <VisibilityOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        {errorMsg && (
          <Alert severity="error" sx={{ borderRadius: '12px' }}>
            {errorMsg}
          </Alert>
        )}

        <Button
          type="submit"
          variant="contained"
          color="primary"
          size="large"
          disabled={loading}
          fullWidth
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
          sx={{ py: 1.3, mt: 0.5, fontSize: '0.96rem' }}
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>

        <Typography
          variant="body2"
          sx={{ textAlign: 'center', color: 'var(--vp-text-secondary)', mt: 1 }}
        >
          New to VibePost?{' '}
          <Link
            to="/signup"
            state={{ from: redirectTo }}
            style={{ color: 'var(--vp-primary)', fontWeight: 700 }}
          >
            Create an account
          </Link>
        </Typography>
      </Box>
    </AuthShell>
  );
}

