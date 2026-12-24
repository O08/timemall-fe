import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { setupAuthGuard } from '../shared/router/guards';
import ChannelView from './views/Channel.vue';
import HomeView from './views/Home.vue';
import TribePageView from './views/TribePageView.vue';





const routes: RouteRecordRaw[] = [
  // 兼容oasis id 访问场景： /rainbow/oasis/home?oasis_id=xxx（必须写在 /:oasisHandle 之前）
  {
    path: '/rainbow/oasis/home',
    name: 'TribeHomeLegacy',
    component: HomeView,
    meta: { requiresAuth: true, title: '部落' }
  },
  {
    path: '/:oasisHandle',
    component: TribePageView, // 父级占位容器
    meta: { requiresAuth: true },
    children: [
      {
        path: '', 
        name: 'TribeHome',
        component: HomeView,
        meta: { title: '部落' }
      },
      {
        path: 'channel/:chn', 
        name: 'TribeChannel',
        component: ChannelView,
        meta: { title: '频道' }
      }
    ]
  }
];


const router = createRouter({
  history: createWebHistory('/'),
  routes
});

setupAuthGuard(router);


export default router;
