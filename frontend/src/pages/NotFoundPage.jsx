import { Link } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import ExploreOffOutlinedIcon from '@mui/icons-material/ExploreOffOutlined';
import { EmptyState } from '../components/common/EmptyState';

export function NotFoundPage() {
  return (
    <Box sx={{ pt: 4 }}>
      <EmptyState
        icon={<ExploreOffOutlinedIcon sx={{ fontSize: 30 }} />}
        title="Page not found"
        description="The page you're looking for doesn't exist or has been moved."
        action={
          <Button component={Link} to="/" variant="contained" color="primary">
            Back to feed
          </Button>
        }
      />
    </Box>
  );
}

