import { Box, Skeleton } from '@mui/material';

export function PostCardSkeleton({ withImage = false }) {
  return (
    <Box className="vp-stream-row">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
        <Skeleton variant="circular" width={42} height={42} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="26%" height={18} />
          <Skeleton variant="text" width="16%" height={14} />
        </Box>
        <Skeleton variant="circular" width={26} height={26} />
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.7, mb: withImage ? 1.75 : 1.5 }}>
        <Skeleton variant="text" width="92%" height={18} />
        <Skeleton variant="text" width="76%" height={18} />
        {!withImage && <Skeleton variant="text" width="48%" height={18} />}
      </Box>

      {withImage && (
        <Skeleton
          variant="rounded"
          height={280}
          sx={{ borderRadius: '12px', mb: 1.75 }}
        />
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pt: 0.5 }}>
        <Skeleton variant="rounded" width={64} height={28} sx={{ borderRadius: '9999px' }} />
        <Skeleton variant="rounded" width={64} height={28} sx={{ borderRadius: '9999px' }} />
        <Skeleton variant="rounded" width={36} height={28} sx={{ borderRadius: '9999px', ml: 'auto' }} />
      </Box>
    </Box>
  );
}

