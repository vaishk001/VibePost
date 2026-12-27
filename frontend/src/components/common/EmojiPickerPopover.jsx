import { useMemo, useState } from 'react';
import { Box, IconButton, InputAdornment, Popover, TextField, Typography } from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { ALL_EMOJIS, EMOJI_CATEGORIES } from '../../data/emojis';

const RECENT_KEY = 'vp_recent_emojis';

function loadRecents() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.slice(0, 16) : [];
  } catch {
    return [];
  }
}

function saveRecent(char) {
  try {
    const current = loadRecents().filter((c) => c !== char);
    localStorage.setItem(RECENT_KEY, JSON.stringify([char, ...current].slice(0, 16)));
  } catch {
    // ignore storage errors
  }
}

export function EmojiPickerPopover({ anchorEl, open, onClose, onSelect }) {
  const [activeCategory, setActiveCategory] = useState('smileys');
  const [search, setSearch] = useState('');
  const [recents, setRecents] = useState(() => loadRecents());

  const displayedEmojis = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      const seen = new Set();
      return ALL_EMOJIS.filter((item) => {
        if (seen.has(item.char)) return false;
        const match = item.keywords.includes(q) || item.char === q;
        if (match) seen.add(item.char);
        return match;
      }).map((item) => item.char);
    }
    if (activeCategory === 'recent') {
      return recents;
    }
    const category = EMOJI_CATEGORIES.find((c) => c.id === activeCategory);
    return category ? category.items.map(([char]) => char) : [];
  }, [activeCategory, search, recents]);

  const handlePick = (char) => {
    saveRecent(char);
    setRecents(loadRecents());
    onSelect(char);
  };

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={() => {
        setSearch('');
        onClose();
      }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      slotProps={{
        paper: {
          sx: {
            width: 312,
            maxWidth: 'calc(100vw - 28px)',
            borderRadius: '18px',
            border: '1px solid var(--vp-border-strong)',
            boxShadow: 'var(--vp-shadow-lg)',
            overflow: 'hidden',
            mt: 0.75,
            backgroundColor: 'var(--vp-surface-elevated)',
          },
        },
      }}
    >
      <Box sx={{ p: 1.5, pb: 1 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search emojis…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon sx={{ fontSize: 18, color: 'var(--vp-text-tertiary)' }} />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label="Clear emoji search"
                    onClick={() => setSearch('')}
                    edge="end"
                  >
                    <CloseRoundedIcon sx={{ fontSize: 15 }} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />
      </Box>

      {!search && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.4,
            px: 1.25,
            pb: 0.75,
            borderBottom: '1px solid var(--vp-divider)',
            overflowX: 'auto',
          }}
        >
          {recents.length > 0 && (
            <IconButton
              size="small"
              onClick={() => setActiveCategory('recent')}
              title="Recent"
              aria-label="Recent emojis"
              aria-pressed={activeCategory === 'recent'}
              sx={{
                fontSize: '1.05rem',
                width: 34,
                height: 32,
                borderRadius: '10px',
                backgroundColor:
                  activeCategory === 'recent' ? 'var(--vp-primary-soft)' : 'transparent',
              }}
            >
              🕒
            </IconButton>
          )}
          {EMOJI_CATEGORIES.map((cat) => (
            <IconButton
              key={cat.id}
              size="small"
              onClick={() => setActiveCategory(cat.id)}
              title={cat.label}
              aria-label={`${cat.label} emojis`}
              aria-pressed={activeCategory === cat.id}
              sx={{
                fontSize: '1.05rem',
                width: 34,
                height: 32,
                borderRadius: '10px',
                backgroundColor:
                  activeCategory === cat.id ? 'var(--vp-primary-soft)' : 'transparent',
              }}
            >
              {cat.icon}
            </IconButton>
          ))}
        </Box>
      )}

      <Box
        sx={{
          p: 1.25,
          height: 220,
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 0.4,
          alignContent: 'start',
        }}
      >
        {displayedEmojis.length === 0 ? (
          <Box sx={{ gridColumn: '1 / -1', textAlign: 'center', py: 5 }}>
            <Typography variant="body2" sx={{ color: 'var(--vp-text-tertiary)' }}>
              {search ? 'No matching emojis found.' : 'Pick an emoji to build your recents.'}
            </Typography>
          </Box>
        ) : (
          displayedEmojis.map((char, idx) => (
            <Box
              key={`${char}-${idx}`}
              component="button"
              type="button"
              onClick={() => handlePick(char)}
              aria-label={`Insert emoji ${char}`}
              sx={{
                border: 0,
                background: 'transparent',
                borderRadius: '10px',
                fontSize: '1.35rem',
                lineHeight: 1,
                height: 36,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'transform 0.14s ease, background-color 0.14s ease',
                '&:hover': {
                  backgroundColor: 'var(--vp-surface-hover)',
                  transform: 'scale(1.16)',
                },
                '&:active': {
                  transform: 'scale(0.92)',
                },
              }}
            >
              {char}
            </Box>
          ))
        )}
      </Box>
    </Popover>
  );
}

