import { useState } from 'react';
import { ImageLightbox } from '../common/ImageLightbox';

export function PostImageGrid({ images = [] }) {
  const [viewerIndex, setViewerIndex] = useState(null);

  if (!images || images.length === 0) return null;

  const visible = images.slice(0, 4);
  const countClass = `vp-image-grid--${visible.length}`;

  return (
    <>
      <div className={`vp-image-grid ${countClass}`}>
        {visible.map((img, idx) => (
          <button
            key={img.publicId || img.url || idx}
            type="button"
            className="vp-image-tile"
            aria-label={`View image ${idx + 1} of ${visible.length}`}
            onClick={(e) => {
              e.stopPropagation();
              setViewerIndex(idx);
            }}
          >
            <img src={img.url} alt={`Post attachment ${idx + 1}`} loading="lazy" />
            <span className="vp-image-tile-overlay" />
          </button>
        ))}
      </div>

      <ImageLightbox
        images={images}
        initialIndex={viewerIndex ?? 0}
        open={viewerIndex !== null}
        onClose={() => setViewerIndex(null)}
      />
    </>
  );
}

