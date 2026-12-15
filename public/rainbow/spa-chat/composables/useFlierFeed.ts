import { computed, ref } from 'vue';
import {
  flierApi,
  FLIER_LIST_URL,
  getFlierErrorMessage,
  type FlierInteractEvent,
  type FlierListResponse,
  type FlierRecord,
} from '../api/flier.api';
import { useAlert } from '../../shared/composables/useAlert';
import { createPagination, usePagination, type PaginationInfo } from '../../shared/composables/usePagination';
import { copyToClipboard } from '../../shared/utils/clipboard.util';
import { formatCmpctNumber } from '../../shared/utils/common.util';

interface UseFlierFeedOptions {
  getFlierUrl(flierId: FlierRecord['flierId']): string;
}

export function useFlierFeed({ getFlierUrl }: UseFlierFeedOptions) {
  const { showAlert } = useAlert();
  const { pageInit, pageGo, pageNext } = usePagination();
  const pageError = ref('');
  const busyFlierIds = ref(new Set<string>());
  let pagination: PaginationInfo<FlierRecord, FlierListResponse>;

  pagination = createPagination<FlierRecord, FlierListResponse>({
    url: FLIER_LIST_URL,
    current: 0,
    pages: 0,
    size: 10,
    responseHandler(response) {
      if (response.code !== 200 || !response.flier) {
        throw new Error(response.message || '传单列表返回异常');
      }

      pagination.size = response.flier.size;
      pagination.current = response.flier.current;
      pagination.pages = response.flier.pages;
      pagination.records = response.flier.current === 1
        ? response.flier.records
        : [...pagination.records, ...response.flier.records];
      pageError.value = '';
    },
    errorHandler(error) {
      pageError.value = '传单加载失败，请稍后重试。';
      console.error('获取传单列表失败:', error);
    },
  });

  const feed = computed(() => pagination.records);
  const isLoading = computed(() => pagination.loading);
  const hasLoaded = computed(() => pagination.initialized);

  async function runPageRequest(request: () => Promise<void>): Promise<void> {
    if (pagination.loading) {
      return;
    }

    pageError.value = '';
    await request();
  }

  function loadPage(page = 1): Promise<void> {
    return runPageRequest(() => page === 1 ? pageInit(pagination) : pageGo(pagination, page));
  }

  function loadNextPage(): void {
    if (pagination.loading || pagination.current >= pagination.pages) {
      return;
    }
    void runPageRequest(() => pageNext(pagination));
  }

  function handleFeedScroll(event: Event): void {
    const element = event.currentTarget;
    if (!(element instanceof HTMLElement)) {
      return;
    }

    if (element.scrollHeight - element.scrollTop - element.clientHeight < 400) {
      loadNextPage();
    }
  }

  function flierKey(flierId: FlierRecord['flierId']): string {
    return String(flierId);
  }

  function isFlierBusy(flier: FlierRecord): boolean {
    return busyFlierIds.value.has(flierKey(flier.flierId));
  }

  function setFlierBusy(flier: FlierRecord, busy: boolean): void {
    const next = new Set(busyFlierIds.value);
    const key = flierKey(flier.flierId);
    if (busy) {
      next.add(key);
    } else {
      next.delete(key);
    }
    busyFlierIds.value = next;
  }

  function formatLikes(likes: FlierRecord['likes']): string {
    const value = Number(likes);
    return !Number.isFinite(value) || value === 0 ? '0' : formatCmpctNumber(value);
  }

  async function interactWithFlier(
    flier: FlierRecord,
    event: FlierInteractEvent
  ): Promise<boolean> {
    if (isFlierBusy(flier)) {
      return false;
    }

    setFlierBusy(flier, true);
    try {
      const { data } = await flierApi.interact(flier.flierId, event);
      if (data.code !== 200) {
        await showAlert(`操作失败：${data.message || '请稍后重试。'}`);
        return false;
      }
      return true;
    } catch (error) {
      await showAlert(`操作失败：${getFlierErrorMessage(error)}`);
      return false;
    } finally {
      setFlierBusy(flier, false);
    }
  }

  async function likeFlier(flier: FlierRecord): Promise<void> {
    if (flier.hasLike === '1') {
      return;
    }

    if (await interactWithFlier(flier, 'receiver_like')) {
      flier.likes = (Number(flier.likes) || 0) + 1;
      flier.hasLike = '1';
      await showAlert('完成阅读传单任务，获得 1 点源能奖励～');
    }
  }

  async function openCta(flier: FlierRecord): Promise<void> {
    if (!flier.ctaLink) {
      return;
    }

    window.open(flier.ctaLink, '_blank', 'noopener');

    if (flier.hasClickCta !== '1') {
      if (!(await interactWithFlier(flier, 'receiver_cta_click'))) {
        return;
      }
      flier.hasClickCta = '1';
    }

  }

  async function shareFlier(flierId: FlierRecord['flierId']): Promise<void> {
    const copied = await copyToClipboard(getFlierUrl(flierId));
    await showAlert(copied ? '已成功复制传单链接到剪贴板。' : '复制失败，请检查剪贴板权限后重试。');
  }

  async function deleteFlier(flier: FlierRecord): Promise<void> {
    if (isFlierBusy(flier)) {
      return;
    }

    setFlierBusy(flier, true);
    try {
      const { data } = await flierApi.deleteCopy(flier.flierCopyId);
      if (data.code !== 200) {
        await showAlert(`操作失败：${data.message || '请稍后重试。'}`);
        return;
      }
      pagination.records = pagination.records.filter((item) => item.flierCopyId !== flier.flierCopyId);
    } catch (error) {
      await showAlert(`操作失败：${getFlierErrorMessage(error)}`);
    } finally {
      setFlierBusy(flier, false);
    }
  }

  return {
    feed,
    isLoading,
    hasLoaded,
    pageError,
    loadPage,
    loadNextPage,
    handleFeedScroll,
    formatLikes,
    isFlierBusy,
    likeFlier,
    openCta,
    shareFlier,
    deleteFlier,
  };
}
