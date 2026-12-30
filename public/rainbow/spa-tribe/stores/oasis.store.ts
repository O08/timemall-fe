import { computed, ref } from 'vue';
import { useRouter } from 'vue-router'
import { defineStore } from 'pinia';
import { useUserStore } from '../../shared/stores/user.store';
import { oasisApi } from '../../shared/api/oasis.api';
import type { OasisAnnounce, OasisChannelItem, FastLinkItem } from '../../shared/types/oasis.types';

const DEFAULT_FAST_LINKS: FastLinkItem[] = [
  {
    id: 'default_link__001',
    linkDetail: '招聘、求职平台',
    linkUrl: 'https://www.zhipin.com',
    logo: 'https://d13-content.oss-cn-hangzhou.aliyuncs.com/common/image/boss-logo.jpg',
    title: 'Boss直聘'
  },
  {
    id: 'default_link__002',
    linkDetail: '线上文档',
    linkUrl: 'https://docs.qq.com',
    logo: 'https://d13-content.oss-cn-hangzhou.aliyuncs.com/common/image/texun-logo.jpg',
    title: '腾讯文档'
  },
  {
    id: 'default_link__003',
    linkDetail: '一站式办公服务平台',
    linkUrl: 'https://www.wps.cn',
    logo: 'https://d13-content.oss-cn-hangzhou.aliyuncs.com/common/image/wps-logo.jpg',
    title: 'WPS'
  },
  {
    id: 'default_link__004',
    linkDetail: 'AI 时代先进生产力平台',
    linkUrl: 'https://www.feishu.cn',
    logo: 'https://d13-content.oss-cn-hangzhou.aliyuncs.com/common/image/feishu-logo.png',
    title: '飞书'
  }
];

export const useOasisStore = defineStore('oasis', () => {
  const userStore = useUserStore();
  const router = useRouter();

  // 当前部落基础信息
  const oasisId = ref<string>('');
  const oasisHandle = ref<string>('');
  const announce = ref<Partial<OasisAnnounce>>({});

  // 快捷链接与频道列表
  const fastLinks = ref<FastLinkItem[]>([]);
  const channelSort = ref<string[]>([]);
  const channelList = ref<OasisChannelItem[]>([]);

  // 加载状态与防重复请求缓存
  const loading = ref(false);
  const loadedHandle = ref<string>('');

  // 管理员权限判断
  const isInitiator = computed<boolean>(() => {
    const currentBrandId = userStore.identity?.brandId;
    const initiatorId = announce.value?.initiator;
    return Boolean(currentBrandId && initiatorId && currentBrandId === initiatorId);
  });

  const isBanned = computed(() => announce.value?.mark === '4');

  const initiatorRole = computed<boolean>(() => isInitiator.value);

  const hasLoaded = computed<boolean>(
    () => Boolean(oasisId.value) && loadedHandle.value === oasisHandle.value
  );

  // 管理员空频道引导状态
  const shouldShowEmptyState = computed<boolean>(
    () => !loading.value && isInitiator.value && channelSort.value.length === 0
  );

  /**
   * 统一处理公告校验、封禁状态拦截，并并发拉取快捷链接与频道列表
   */
  async function handleAnnounceResolved( announceData: OasisAnnounce | null | undefined ): Promise<void> {
    if (!announceData?.id) {
      window.location.href = '/rainbow/teixcalaanli';
      return;
    }

    announce.value = announceData;
    oasisId.value = String(announceData.id);
    oasisHandle.value = announceData.handle;

    const oasisHomeUrl = `/${announceData.handle}`;
    // 违规封禁（mark === '4'）强制跳回部落主页展示封禁状态
    if (announceData.mark === '4' && window.location.pathname !== oasisHomeUrl) {
      await router.replace(oasisHomeUrl);
      return;
    }

    // 并发拉取快捷链接与频道列表
    const [fastLinksRes, channelListRes] = await Promise.all([
      oasisApi.fetchFastLinks(oasisId.value),
      oasisApi.fetchOasisChannelList(oasisId.value)
    ]);

    const fastLinksBody = fastLinksRes.data as Record<string, any>;
    if (fastLinksBody?.code === 200) {
      fastLinks.value = fastLinksBody.link?.length ? fastLinksBody.link : DEFAULT_FAST_LINKS;
    }

    const channelBody = channelListRes.data as Record<string, any>;
    if (channelBody?.code === 200) {
      const list: OasisChannelItem[] = channelBody.channel ?? [];
      channelList.value = list;
      channelSort.value = channelBody.sort?.length ? channelBody.sort : list.map((item) => item.oasisChannelId);
    }


    loadedHandle.value = announceData.handle;
  }

  /**
   * 兼容旧版通过 oasisId 加载（如 /rainbow/oasis/home?oasis_id=xxx）
   */
  async function loadAnnounceById(id: string): Promise<void> {
    if (!id) return;
    loading.value = true;
    try {
      const res = await oasisApi.loadAnnounceUsingId(id);
      const body = res.data as Record<string, any>;
      if (body?.code === 200) {
        await handleAnnounceResolved(body.announce);
      }
    } catch (error) {
      console.error('[oasis.store] 按 ID 加载部落信息失败:', error);
    } finally {
      loading.value = false;
    }
  }

  /**
   * 根据部落 handle 加载公告、快捷链接与频道列表（复用 handleAnnounceResolved）
   */
  async function loadAnnounceAndChannelList(
    handle: string,
    force = false
  ): Promise<void> {
    if (!handle) return;

    if (!force && loadedHandle.value === handle && oasisId.value) {
      return;
    }

    loading.value = true;
    oasisHandle.value = handle;

    try {
      const announceRes = await oasisApi.loadAnnounceUsingHandle(handle);
      const announceBody = announceRes.data as Record<string, any>;
      if (announceBody?.code === 200) {
        await handleAnnounceResolved(announceBody.announce);
      }
    } catch (error) {
      console.error('[oasis.store] 加载部落信息与频道失败:', error);
    } finally {
      loading.value = false;
    }
  }

  /**
   * 仅刷新当前部落的快捷链接
   */
  async function reloadFastLinks(): Promise<void> {
    if (!oasisId.value) return;
    const res = await oasisApi.fetchFastLinks(oasisId.value);
    const body = res.data as Record<string, any>;
    if (body?.code === 200) {
      fastLinks.value = body.link?.length ? body.link : DEFAULT_FAST_LINKS;
    }

  }

  /**
   * 仅刷新当前部落的频道列表
   */
  async function reloadChannelList(): Promise<void> {
    if (!oasisId.value) return;
    const res = await oasisApi.fetchOasisChannelList(oasisId.value);
    const body = res.data as Record<string, any>;
    if (body?.code === 200) {
      const list: OasisChannelItem[] = body.channel ?? [];
      channelList.value = list;
      channelSort.value = body.sort?.length ? body.sort : list.map((item) => item.oasisChannelId);
    }

  }

  /**
   * 根据 oasisChannelId 获取单个频道元数据
   */
  function getChannelData(channelId: string): OasisChannelItem | undefined {
    return channelList.value.find((item) => item.oasisChannelId === channelId);
  }

  /**
   * 重置部落状态
   */
  function resetOasisState(): void {
    oasisId.value = '';
    oasisHandle.value = '';
    announce.value = {};
    fastLinks.value = [];
    channelSort.value = [];
    channelList.value = [];
    loadedHandle.value = '';
  }

  return {
    isBanned,
    oasisId,
    oasisHandle,
    announce,
    fastLinks,
    channelSort,
    channelList,
    loading,
    hasLoaded,
    isInitiator,
    initiatorRole,
    shouldShowEmptyState,
    loadAnnounceById,
    loadAnnounceAndChannelList,
    reloadFastLinks,
    reloadChannelList,
    getChannelData,
    resetOasisState
  };
});
