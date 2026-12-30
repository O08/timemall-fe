import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { setupAuthGuard } from '../shared/router/guards';
import ChannelView from './views/Channel.vue';
import HomeView from './views/Home.vue';
import TribePageView from './views/TribePageView.vue';
import CommissionView from './views/Commission.vue';
import MetricsView from './views/Metrics.vue';
import ContributorsView from './views/Contributors.vue';
import MembershipOrderView from './views/MembershipOrder.vue';
import MetricPageView from './views/MetricPageView.vue';
import EquityView from './views/Equity.vue';
import MembershipView from './views/Membership.vue';





// subNav 标识在 SubNav中需要激活的入口
const routes: RouteRecordRaw[] = [
  // 兼容 oasis id 访问场景：/rainbow/oasis/home?oasis_id=xxx（必须写在 /:oasisHandle 之前）
  {
    path: '/rainbow/oasis/home',
    name: 'TribeHomeLegacy',
    component: HomeView,
    meta: { requiresAuth: true, title: '部落', subNav: 'home', allowBanned: true }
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
        meta: { title: '部落', subNav: 'home', allowBanned: true }
      },
      {
        path: 'equity',
        name: 'TribeEquity',
        component: EquityView,
        meta: { title: '权益赞助', subNav: 'home' }
      },
      {
        path: 'membership',
        name: 'TribeMembership',
        component: MembershipView,
        meta: { title: '订阅会员', subNav: 'home' }  
      },
      {
        path: 'channel/:chn',
        name: 'TribeChannel',
        component: ChannelView,
        meta: { title: '频道' }
      },
      {
        path: 'commission',
        name: 'TribeCommission',
        component: CommissionView,
        meta: { title: '委托', subNav: 'home' }
      },
      {
        path: 'metrics',
        component: MetricPageView, // 有默认子路由的父路由不设 name，避免重名冲突
        meta: { subNav: 'home' }, // 子路由自动继承 subNav: 'home'
        children: [
          {
            path: '',
            name: 'TribeMetrics',
            component: MetricsView,
            meta: { title: '部落概况' }
          },
          {
            path: 'contributors',
            name: 'TribeContributors',
            component: ContributorsView,
            meta: { title: '活跃成员' }
          },
          {
            path: 'membership-order',
            name: 'TribeMembershipOrder',
            component: MembershipOrderView,
            meta: { title: '会员订阅' }
          }
        ]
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
