import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { createPagination, usePagination } from '../../shared/composables/usePagination';
import { commissionApi } from '../api/commission.api';
import { useOasisStore } from './oasis.store';
import { useUserStore } from '../../shared/stores/user.store';
import type { CommissionItem } from '../types/commission.types';
import type { ApiResponse } from '../../shared/types/user.types';
import { useAlert } from '../../shared/composables/useAlert';
import { CommissionTag } from '../../shared/constants/tm.constant';


interface CommissionFilterParam {
  q: string;
  tag: string;
  sort: string;
  filter: string;
  oasisId: string;
  worker: string;
}


export const useCommissionStore = defineStore('commission', () => {
  const oasisStore = useOasisStore();
  const userStore = useUserStore();
  const { showAlert } = useAlert();
  const { pageInit, pageInitOnce, pageNext, resetPage } = usePagination();

  const total = ref(0);

  // 使用项目标准分页工具创建响应式分页对象
  const pagination = createPagination<CommissionItem, ApiResponse, CommissionFilterParam>({
    url: '/api/v1/team/commission',
    size: 10,
    param: {
      q: '',
      tag: '',
      sort: '1',
      filter: '',
      oasisId: '',
      worker: ''
    },
    paramHandler: (info) => {
      info.param.oasisId = oasisStore.oasisId;
    },
    responseHandler: (res) => {
      if (res.code === 200 && res.commission) {
        const { size, current, pages, records = [], total: totalCount = 0 } = res.commission;
        pagination.size = size;
        pagination.current = current;
        pagination.pages = pages;
        total.value = totalCount;

        if (current <= 1) {
          // 首次加载、搜索、筛选或排序时：重置列表
          pagination.records = records;
        } else {
          // 加载更多时：去重追加到现有列表下方
          const existingIds = new Set(pagination.records.map((item) => item.id));
          const uniqueIncoming = records.filter((item) => !existingIds.has(item.id));
          pagination.records.push(...uniqueIncoming);
        }
      }
    },
    errorHandler: (err) => {
      const msg = err instanceof Error ? err.message : '加载委托列表失败，请稍后重试';
      showAlert(msg);
    }
  });


  const hasMore = computed(
    () => pagination.records.length > 0 && pagination.current < pagination.pages
  );

  function loadMore(): Promise<void> {
    if (pagination.loading || !hasMore.value) {
      return Promise.resolve();
    }
    return pageNext(pagination);
  }

  function initList(): Promise<void> {
    resetPage(pagination);
    resetFilterParams();
    if (!oasisStore.oasisId) return Promise.resolve();
    return pageInit(pagination);
  }

  function initListOnce(): Promise<void> {
    if (!oasisStore.oasisId) return Promise.resolve();
    return pageInitOnce(pagination);
  }

  function searchByKeyword(): Promise<void> {
    pagination.param.filter = '';
    pagination.param.worker = '';
    pagination.param.tag = '';
    pagination.param.sort = '1';
    return pageInit(pagination);
  }

  function applyFilter(filterVal: string): Promise<void> {
    pagination.param.filter = filterVal;
    pagination.param.worker = filterVal === '1' ? (userStore.identity?.brandId ?? '') : '';
    return pageInit(pagination);
  }

  function applyStatusTag(tagVal: string): Promise<void> {
    pagination.param.tag = tagVal;
    return pageInit(pagination);
  }

  function applySort(sortVal: string): Promise<void> {
    pagination.param.sort = sortVal || '1';
    return pageInit(pagination);
  }

  async function addCommission(payload: {
    title: string;
    bonus: string;
    sow: string;
    deliveryCycle: string;
  }) {
    const res = await commissionApi.createCommission({
      oasisId: oasisStore.oasisId,
      ...payload
    });
    if (res.data.code === 200) {
        resetFilterParams();
        await pageInit(pagination);
    }
    return res.data;
  }

  async function examineCommission(commissionId: string, tag: string) {
    const res = await commissionApi.examineCommission({ commissionId, tag });
    if (res.data.code === 200) {
      if (pagination.param.tag) {
        pagination.records = pagination.records.filter((item) => item.id !== commissionId);
        total.value = Math.max(0, total.value - 1);
      } else {
        const target = pagination.records.find((item) => item.id === commissionId);
        if (target) target.tag = tag;
      }
    }
    return res.data;
  }

  function resetFilterParams(): void {
    pagination.param.q = '';
    pagination.param.tag = '';
    pagination.param.sort = '1';
    pagination.param.filter = '';
    pagination.param.worker = '';
  }

  async function acceptCommission(commissionId: string) {
    const res = await commissionApi.acceptCommission({
      oasisId: oasisStore.oasisId,
      commissionId,
      brandId: userStore.identity?.brandId ?? ''
    });
    if (res.data.code === 200) {
       // 若当前主动按状态筛选且新状态不再匹配，则从当前筛选列表中移除；否则原地更新状态与接单人
        if (pagination.param.tag) {
            pagination.records = pagination.records.filter((item) => item.id !== commissionId);
            total.value = Math.max(0, total.value - 1);
        } else {
            const target = pagination.records.find((item) => item.id === commissionId);
            if (target) {
                target.tag = CommissionTag.ACCEPT;
                target.workerName = userStore.identity?.brandName;
            }
        }
    }
    return res.data;
  }

  async function updateCommission(payload: {
    id: string;
    title: string;
    bonus: string;
    sow: string;
  }) {
    const res = await commissionApi.updateCommission(payload);
    if (res.data.code === 200) {
      const target = pagination.records.find((item) => item.id === payload.id);
      if (target) Object.assign(target, payload);
    }
    return res.data;
  }

  async function deleteCommission(id: string): Promise<ApiResponse> {
    const res = await commissionApi.deleteCommission(id);
    if (res.data.code === 200) {
      pagination.records = pagination.records.filter((item) => item.id !== id);
      total.value = Math.max(0, total.value - 1);
    }
    return res.data;
  }

  return {
    pagination,
    hasMore,
    total,
    initList,
    initListOnce,
    searchByKeyword,
    applyFilter,
    applyStatusTag,
    applySort,
    loadMore,
    addCommission,
    examineCommission,
    acceptCommission,
    updateCommission,
    deleteCommission
  };
});
