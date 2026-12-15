import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { setupAuthGuard } from '../shared/router/guards';
import FlierInboxView from './views/FlierInbox.vue';
import MessagesView from './views/Messages.vue';


const routes: RouteRecordRaw[] = [
  {
    path: '/flier/inbox',
    name: 'DigitalFlierInbox',
    component: FlierInboxView,
    meta: {
      requiresAuth: true,
      title: '已收到的传单'
    }
  },
  {
    path: '/messages/:friendId?',
    name: 'PrivateMessages',
    component: MessagesView,
    meta: {
      requiresAuth: true,
      title: '私信消息'
    }
  }
];

const router = createRouter({
  history: createWebHistory('/'),
  routes
});

setupAuthGuard(router);


export default router;
