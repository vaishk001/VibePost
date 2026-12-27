import { useLocation, useNavigate } from 'react-router-dom';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import { useAuth } from '../../context/AuthContext';
import { useComposer } from '../../context/ComposerContext';

export function MobileBottomNav() {
  const { user, isAuthenticated } = useAuth();
  const { openCompose } = useComposer();
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';
  const isExplore = location.pathname.startsWith('/explore');
  const isProfile =
    isAuthenticated &&
    user?.username &&
    (location.pathname === `/u/${user.username}` || location.pathname === '/profile');

  return (
    <nav className="vp-mobile-bottom-nav" aria-label="Mobile navigation">
      <button
        type="button"
        className={`vp-mobile-nav-btn${isHome ? ' is-active' : ''}`}
        onClick={() => navigate('/')}
        aria-label="Feed"
      >
        {isHome ? <HomeRoundedIcon /> : <HomeOutlinedIcon />}
        <span>Feed</span>
      </button>

      <button
        type="button"
        className={`vp-mobile-nav-btn${isExplore ? ' is-active' : ''}`}
        onClick={() => navigate('/explore')}
        aria-label="Explore"
      >
        {isExplore ? <ExploreRoundedIcon /> : <ExploreOutlinedIcon />}
        <span>Explore</span>
      </button>

      <button
        type="button"
        className="vp-mobile-nav-btn"
        onClick={() => {
          if (!isAuthenticated) {
            navigate('/login', { state: { from: location.pathname } });
            return;
          }
          openCompose();
        }}
        aria-label="Create post"
      >
        <span className="vp-mobile-compose-pill">
          <AddRoundedIcon />
        </span>
      </button>

      <button
        type="button"
        className={`vp-mobile-nav-btn${isProfile ? ' is-active' : ''}`}
        onClick={() => {
          if (isAuthenticated && user?.username) {
            navigate(`/u/${encodeURIComponent(user.username)}`);
          } else {
            navigate('/login', { state: { from: location.pathname } });
          }
        }}
        aria-label={isAuthenticated ? 'Profile' : 'Sign in'}
      >
        {isProfile ? <PersonRoundedIcon /> : <PersonOutlineRoundedIcon />}
        <span>{isAuthenticated ? 'Profile' : 'Sign in'}</span>
      </button>
    </nav>
  );
}

