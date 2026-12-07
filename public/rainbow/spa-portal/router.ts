import { createRouter, createWebHistory } from 'vue-router';
import { setupAuthGuard } from '../shared/router/guards';
import HomeView from './views/HomeView.vue';
import FinanceView from './views/FinanceView.vue';
import CapitalFlowView from './views/CapitalFlowView.vue';
import TransactionsView from './views/TransactionsView.vue';
import AssetsDistributionView from './views/AssetsDistributionView.vue';
import JoinOasisView from './views/JoinOasisView.vue';
import CreateOasisView from './views/CreateOasisView.vue';

const router = createRouter({
  // 接管 /rainbow 路径下的路由
  history: createWebHistory('/rainbow'),
  routes: [
    {
      path: '/teixcalaanli',
      name: 'Home',
      component: HomeView,
      meta: { requiresAuth: true,  title: '彩虹部落'}
    },
    {
      path: '/finance',
      name: 'Finance',
      component: FinanceView,
      meta: { requiresAuth: true, title: '账户' }
    },
    {
      path: '/capital-flow',
      name: 'CapitalFlow',
      component: CapitalFlowView,
      meta: { requiresAuth: true, title: '资金转出' }
    },
    {
      path: '/transactions',
      name: 'Transactions',
      component: TransactionsView,
      meta: { requiresAuth: true, title: '历史交易' }
    },
    {
      path: '/assets-distribution',
      name: 'AssetsDistribution',
      component: AssetsDistributionView,
      meta: { requiresAuth: true, title: '待付佣金' }
    },
    {
      path: '/join-oasis',
      name: 'JoinOasis',
      component: JoinOasisView,
      meta: { requiresAuth: true, title: '部落邀请' }
    },
    {
      path: '/create-oasis',
      name: 'CreateOasis',
      component: CreateOasisView,
      meta: { requiresAuth: true, title: '创建部落' }
    }
    
  ]
});

// 挂载共享登录守卫
setupAuthGuard(router);

export default router;
