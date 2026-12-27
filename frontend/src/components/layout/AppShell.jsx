import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { TopNavbar } from './TopNavbar';
import { LeftSidebar } from './LeftSidebar';
import { RightSidebar } from './RightSidebar';
import { MobileBottomNav } from './MobileBottomNav';
import { PostComposerDialog } from '../post/PostComposerDialog';
import { EditPostDialog } from '../post/EditPostDialog';
import { AccountSettingsDialog } from '../profile/AccountSettingsDialog';
import { useAuth } from '../../context/AuthContext';

export function AppShell() {
  const { isAuthenticated } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="vp-dashboard">
      <a href="#vp-main-content" className="vp-skip-link">
        Skip to main content
      </a>

      <TopNavbar onOpenSettings={isAuthenticated ? () => setSettingsOpen(true) : undefined} />

      <div className="vp-dashboard-body">
        <LeftSidebar onOpenSettings={isAuthenticated ? () => setSettingsOpen(true) : undefined} />
        <main id="vp-main-content" className="vp-main-column" tabIndex={-1}>
          <Outlet />
        </main>
        <RightSidebar />
      </div>

      <MobileBottomNav />
      <PostComposerDialog />
      <EditPostDialog />
      {isAuthenticated && (
        <AccountSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}
