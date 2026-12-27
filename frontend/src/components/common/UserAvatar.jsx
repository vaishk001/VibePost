import { Avatar } from '@mui/material';
import { getAvatarGradient, getInitials } from '../../utils/formatUtils';

export function UserAvatar({ user, size = 40, sx = {}, onClick, alt }) {
  const src = user?.avatar?.url || user?.avatarUrl || undefined;
  const displayName = user?.displayName || user?.username || '';
  const username = user?.username || '';
  const initials = getInitials(displayName, username);
  const bg = getAvatarGradient(username || displayName || 'vp');

  return (
    <Avatar
      src={src}
      alt={alt || displayName || username || 'User avatar'}
      onClick={onClick}
      sx={{
        width: size,
        height: size,
        fontSize: Math.max(12, Math.round(size * 0.36)),
        fontFamily: 'var(--vp-font-display)',
        fontWeight: 700,
        letterSpacing: '0.01em',
        background: src ? 'var(--vp-surface-muted)' : bg,
        color: '#FFFFFF',
        border: '1.5px solid var(--vp-border)',
        flexShrink: 0,
        cursor: onClick ? 'pointer' : 'inherit',
        ...sx,
      }}
    >
      {initials}
    </Avatar>
  );
}

