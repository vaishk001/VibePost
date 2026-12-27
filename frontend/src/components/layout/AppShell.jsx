import { Outlet } from 'react-router-dom';
import { LeftSidebar } from './LeftSidebar';
import { RightSidebar } from './RightSidebar';
import { MobileHeader } from './MobileHeader';
import { MobileBottomNav } from './MobileBottomNav';
import { PostComposerDialog } from '../post/PostComposerDialog';
import { EditPostDialog } from '../post/EditPostDialog';

export function AppShell() {
  return (
    <div className="vp-app-shell">
      <a href="#vp-main-content" className="vp-skip-link">
        Skip to main content
      </a>
      <MobileHeader />
      <LeftSidebar />
      <main id="vp-main-content" className="vp-main-column" tabIndex={-1}>
        <Outlet />
      </main>
      <RightSidebar />
      <MobileBottomNav />
      <PostComposerDialog />
      <EditPostDialog />
    </div>
  );
}

