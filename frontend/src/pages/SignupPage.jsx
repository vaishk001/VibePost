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
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import { APP_CONFIG } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../utils/errorUtils';
import { AuthShell } from '../components/auth/AuthShell';

export function SignupPage() {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const hasLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setFieldErrors({});

    const payload = {
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      password,
      ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
      ...(bio.trim() ? { bio: bio.trim() } : {}),
    };

    try {
      const user = await signup(payload);
      toast.success(`Account created! Welcome, @${user.username}.`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setErrorMsg(getErrorMessage(err, 'Could not create your account. Please check your details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Box sx={{ mb: 2.5 }}>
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
          Create your account
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)' }}>
          Join VibePost in seconds — no clutter, just real conversations.
        </Typography>
      </Box>

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <TextField
            label="Display name"
            placeholder="Alex Rivera"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            inputProps={{ maxLength: APP_CONFIG.maxDisplayNameLength }}
            error={Boolean(fieldErrors.displayName)}
            helperText={fieldErrors.displayName}
            fullWidth
          />
          <TextField
            label="Username"
            placeholder="alex_rivera"
            value={username}
            onChange={(e) =>
              setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
            }
            inputProps={{ maxLength: 30 }}
            error={Boolean(fieldErrors.username)}
            helperText={fieldErrors.username || '3–30 chars: a-z, 0-9, _'}
            required
            fullWidth
          />
        </Box>

        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={Boolean(fieldErrors.email)}
          helperText={fieldErrors.email}
          required
          fullWidth
        />

        <Box>
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={Boolean(fieldErrors.password)}
            helperText={fieldErrors.password}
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

          {password.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mt: 1, px: 0.5 }}>
              {[
                { ok: hasLength, label: '8+ characters' },
                { ok: hasLetter, label: '1 letter' },
                { ok: hasNumber, label: '1 number' },
              ].map((rule) => (
                <Box
                  key={rule.label}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.45,
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: rule.ok ? 'var(--vp-success)' : 'var(--vp-text-tertiary)',
                  }}
                >
                  {rule.ok ? (
                    <CheckCircleRoundedIcon sx={{ fontSize: 14 }} />
                  ) : (
                    <RadioButtonUncheckedRoundedIcon sx={{ fontSize: 14 }} />
                  )}
                  {rule.label}
                </Box>
              ))}
            </Box>
          )}
        </Box>

        <TextField
          label="Bio (optional)"
          placeholder="What are you into?"
          multiline
          rows={2}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          inputProps={{ maxLength: APP_CONFIG.maxBioLength }}
          error={Boolean(fieldErrors.bio)}
          helperText={fieldErrors.bio || `${bio.length}/${APP_CONFIG.maxBioLength}`}
          fullWidth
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
          {loading ? 'Creating account…' : 'Create account'}
        </Button>

        <Typography
          variant="body2"
          sx={{ textAlign: 'center', color: 'var(--vp-text-secondary)', mt: 0.75 }}
        >
          Already have an account?{' '}
          <Link
            to="/login"
            state={{ from: redirectTo }}
            style={{ color: 'var(--vp-primary)', fontWeight: 700 }}
          >
            Sign in
          </Link>
        </Typography>
      </Box>
    </AuthShell>
  );
}

