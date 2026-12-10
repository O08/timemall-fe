import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { setupAuthGuard } from '../shared/router/guards';
import GalleryView from './views/Gallery.vue';
import ChannelsView from './views/Channels.vue';


const routes: RouteRecordRaw[] = [
  {
    path: '/:oasisHandle/apps',
    name: 'MiniAppGallery',
    component: GalleryView,
    meta: {
      requiresAuth: true,
      title: '应用中心 | 频道助手'
    }
  },
  {
    path: '/:oasisHandle/channels',
    name: 'ChannelOverview',
    component: ChannelsView,
    meta: {
      requiresAuth: true,
      title: '概览 | 频道助手'
    }
  }
];

const router = createRouter({
  history: createWebHistory('/'),
  routes
});

setupAuthGuard(router);


export default router;
