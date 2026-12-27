import { Box, Skeleton } from '@mui/material';

export function PostCardSkeleton({ withImage = false }) {
  return (
    <Box className="vp-card" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.75 }}>
        <Skeleton variant="circular" width={42} height={42} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="32%" height={20} />
          <Skeleton variant="text" width="22%" height={16} />
        </Box>
        <Skeleton variant="circular" width={28} height={28} />
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mb: withImage ? 2 : 1.5 }}>
        <Skeleton variant="text" width="96%" height={20} />
        <Skeleton variant="text" width="84%" height={20} />
        {!withImage && <Skeleton variant="text" width="58%" height={20} />}
      </Box>

      {withImage && (
        <Skeleton
          variant="rounded"
          height={260}
          sx={{ borderRadius: '14px', mb: 2 }}
        />
      )}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          pt: 1.25,
          borderTop: '1px solid var(--vp-divider)',
        }}
      >
        <Skeleton variant="rounded" width={68} height={30} sx={{ borderRadius: '9999px' }} />
        <Skeleton variant="rounded" width={68} height={30} sx={{ borderRadius: '9999px' }} />
        <Skeleton variant="rounded" width={44} height={30} sx={{ borderRadius: '9999px', ml: 'auto' }} />
      </Box>
    </Box>
  );
}

