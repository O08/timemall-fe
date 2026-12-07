<script setup lang="ts">
import { onMounted } from 'vue';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';
import { usePagination, createPagination } from '../../shared/composables/usePagination';
import BasePagination from '../../shared/components/BasePagination.vue';

interface DistributionRecord {
  oasisId: string;
  oasisAvatar?: string;
  oasisHandle: string;
  item: string;
  val: string;
  rate: string;
  drawable: string;
  [key: string]: unknown;
}

interface DistributionResponse {
  code: number;
  message: string;
  distribution?: {
    size: number;
    current: number;
    total: number;
    pages: number;
    records: DistributionRecord[];
  };
}

const oasisNavStore = useOasisNavStore();
const { pageInit } = usePagination();

const pagination = createPagination<DistributionRecord, DistributionResponse>({
  url: '/api/v1/team/finance_distribute', 
  size: 10,
  responseHandler(data) {
    if (data.code === 200 && data.distribution) {
      pagination.size = data.distribution.size;
      pagination.current = data.distribution.current;
      pagination.pages = data.distribution.pages;
      pagination.records = data.distribution.records;
    }
  },
  errorHandler(error) {
    console.error('加载佣金分布数据失败:', error);
  },
});

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = oasisNavStore.oasisAvatarDefault;
  }
}

onMounted(() => {
  pageInit(pagination);
});
</script>

<template>
  <div class="distribution-container">
    <div class="page-header-monolith">
      <div class="title-wrapper">
        <span class="title-anchor"></span>
        <h1 class="main-heading">佣金分析</h1>
      </div>
      <p class="header-description">查阅、跟踪、收取在部落接取任务赚取到的佣金。</p>
      <div class="header-divider"></div>
    </div>

    <table class="table table-dark table-borderless table-hover tb-fd-wd-fixed align-middle mb-0 mt-5">
      <thead>
        <tr>
          <th class="w-50">部落</th>
          <th scope="col">未付佣金（元）</th>
          <th scope="col">占比(%)</th>
          <th scope="col">部落资金余额（元）</th>
        </tr>
      </thead>
      <tbody :style="{ opacity: pagination.loading ? 0.55 : 1, transition: 'opacity 0.15s ease' }">
        <tr v-for="record in pagination.records" :key="record.oasisId">
          <td>
            <div style="display: flex; align-items: center; gap: 6px">
              <img class="oasis-avatar-tiny"
                :src="record.oasisAvatar || oasisNavStore.oasisAvatarDefault"
                @error.once="handleAvatarError"/>
              <span v-if="Number(record.drawable) > 0 && Number(record.val) > 0" class="blue-light">
                可收账
              </span>
              <a class="url-link" :href="'/' + record.oasisHandle">
                <span class="fd-item">{{ record.item }}</span>
              </a>
            </div>
          </td>
          <td class="font-mono">{{ record.val }}</td>
          <td class="font-mono">
            {{ (Number(record.rate) * 100).toFixed(4) }}
          </td>
          <td class="font-mono">
            {{ record.drawable }}
          </td>
        </tr>
      </tbody>
    </table>

    <!-- 空数据状态卡片 -->
    <div v-if="pagination.initialized && !pagination.loading && pagination.records.length === 0" class="tb-empty-data-wrapper">
      <div class="empty-vector-icon">
        <i class="bi bi-pie-chart fs-1"></i>
      </div>
      <h4 class="empty-primary-title">未找到资产记录</h4>
      <p class="empty-secondary-desc">当前未检索到任何相关的资产信息。</p>
    </div>

    <!-- 分页器 -->
    <div class="mt-3 mb-5">
      <BasePagination :info="pagination" :pager-count="5" hide-on-single-page/>
    </div>
  </div>
</template>

<style lang="scss">
.distribution-container {
  .tb-fd-wd-fixed {
    min-width: 800px;
  }

  .w-75 {
    width: 75%;
  }

  .fd-item {
    width: 100%;
    white-space: pre-wrap;
    text-overflow: ellipsis;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    display: -webkit-box;
    overflow: hidden;
  }

  .font-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

  .blue-light {
    color: #fff;
    text-align: center;
    background-color: #d2691e;
    border-color: #d2691e;
    border-radius: 3px;
    height: 18px;
    padding: 0 6px;
    font-size: 10px;
    font-weight: 700;
    line-height: 18px;
    display: inline-block;
    min-width: 48px;
    flex-shrink: 0;
  }
}
</style>
