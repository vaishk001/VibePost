import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { IconButton } from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

const ToastContext = createContext(null);

const ICONS = {
  success: <CheckCircleRoundedIcon sx={{ fontSize: 20, color: 'var(--vp-success)' }} />,
  error: <ErrorRoundedIcon sx={{ fontSize: 20, color: 'var(--vp-danger)' }} />,
  warning: <WarningAmberRoundedIcon sx={{ fontSize: 20, color: 'var(--vp-warning)' }} />,
  info: <InfoRoundedIcon sx={{ fontSize: 20, color: 'var(--vp-primary)' }} />,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, leaving: true } : item))
    );
    const existing = timersRef.current.get(id);
    if (existing) clearTimeout(existing);
    const removeTimer = setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
      timersRef.current.delete(id);
    }, 230);
    timersRef.current.set(id, removeTimer);
  }, []);

  const showToast = useCallback(
    (message, variant = 'info', duration = 3600) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant, leaving: false }]);
      const timer = setTimeout(() => dismiss(id), duration);
      timersRef.current.set(id, timer);
      return id;
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      showToast,
      success: (msg, duration) => showToast(msg, 'success', duration),
      error: (msg, duration) => showToast(msg, 'error', duration ?? 4800),
      warning: (msg, duration) => showToast(msg, 'warning', duration),
      info: (msg, duration) => showToast(msg, 'info', duration),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="vp-toast-stack" role="region" aria-live="polite" aria-label="Notifications">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`vp-toast${toast.leaving ? ' is-leaving' : ''}`}
            role={toast.variant === 'error' ? 'alert' : 'status'}
          >
            {ICONS[toast.variant] || ICONS.info}
            <span style={{ flex: 1 }}>{toast.message}</span>
            <IconButton
              size="small"
              aria-label="Dismiss notification"
              onClick={() => dismiss(toast.id)}
              sx={{ color: 'var(--vp-text-tertiary)', p: 0.4 }}
            >
              <CloseRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

