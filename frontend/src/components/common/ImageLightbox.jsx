import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, IconButton, Typography } from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded';
import ZoomOutRoundedIcon from '@mui/icons-material/ZoomOutRounded';

export function ImageLightbox({ images = [], initialIndex = 0, open, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setIndex(initialIndex);
    setZoomed(false);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        setZoomed(false);
        setIndex((i) => (i + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setZoomed(false);
        setIndex((i) => (i - 1 + images.length) % images.length);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, images.length, onClose]);

  if (!open || images.length === 0) return null;

  const current = images[index] || images[0];
  const hasMultiple = images.length > 1;

  const handlePrev = (e) => {
    e.stopPropagation();
    setZoomed(false);
    setIndex((i) => (i - 1 + images.length) % images.length);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setZoomed(false);
    setIndex((i) => (i + 1) % images.length);
  };

  return createPortal(
    <div
      className="vp-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      onClick={onClose}
    >
      {/* Top control bar */}
      <Box
        onClick={(e) => e.stopPropagation()}
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          px: 2.5,
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)',
          zIndex: 2,
        }}
      >
        <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 600, fontSize: '0.9rem' }}>
          {hasMultiple ? `${index + 1} / ${images.length}` : 'Image Preview'}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton
            aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            onClick={() => setZoomed((z) => !z)}
            sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' } }}
          >
            {zoomed ? <ZoomOutRoundedIcon /> : <ZoomInRoundedIcon />}
          </IconButton>
          <IconButton
            component="a"
            href={current.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open original image"
            sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' } }}
          >
            <OpenInNewRoundedIcon fontSize="small" />
          </IconButton>
          <IconButton
            aria-label="Close image viewer"
            onClick={onClose}
            sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.14)', '&:hover': { bgcolor: 'rgba(255,255,255,0.26)' } }}
          >
            <CloseRoundedIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Prev / Next arrows */}
      {hasMultiple && (
        <>
          <IconButton
            aria-label="Previous image"
            onClick={handlePrev}
            sx={{
              position: 'fixed',
              left: { xs: 10, sm: 24 },
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#fff',
              bgcolor: 'rgba(15, 23, 42, 0.6)',
              border: '1px solid rgba(255,255,255,0.16)',
              zIndex: 2,
              '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.85)' },
            }}
          >
            <ChevronLeftRoundedIcon fontSize="large" />
          </IconButton>
          <IconButton
            aria-label="Next image"
            onClick={handleNext}
            sx={{
              position: 'fixed',
              right: { xs: 10, sm: 24 },
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#fff',
              bgcolor: 'rgba(15, 23, 42, 0.6)',
              border: '1px solid rgba(255,255,255,0.16)',
              zIndex: 2,
              '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.85)' },
            }}
          >
            <ChevronRightRoundedIcon fontSize="large" />
          </IconButton>
        </>
      )}

      {/* Main image */}
      <img
        src={current.url}
        alt={`Attachment ${index + 1}`}
        className={`vp-lightbox-img${zoomed ? ' is-zoomed' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          setZoomed((z) => !z);
        }}
      />
    </div>,
    document.body
  );
}

