import type { Router } from 'vue-router';
import { useUserStore } from '../stores/user.store';
import { goLoginPage } from '../utils/pagenav.util';

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    title?: string;
  }
}

export function setupAuthGuard(router: Router): void {
  router.beforeEach(async (to) => {
    const userStore = useUserStore();
    if (!userStore.authInitFinish) {
      await userStore.fetchUserInfo(Boolean(to.meta.requiresAuth));
    } else if (to.meta.requiresAuth && !userStore.isLoggedIn) {
      goLoginPage();
      return false;
    }
  });

  router.afterEach((to) => {
    cleanupOrphanedModals();
    document.title = to.meta.title || '班蔚';
  });
}

function cleanupOrphanedModals(): void {
  document.querySelectorAll('.modal-backdrop').forEach((el) => el.remove());
  document.body.classList.remove('modal-open');
  document.body.style.removeProperty('overflow');
  document.body.style.removeProperty('padding-right');
}
