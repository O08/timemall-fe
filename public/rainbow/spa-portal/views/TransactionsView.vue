<script setup lang="ts">
import { onMounted } from 'vue';
import { renderDateInChina } from '../../shared/utils/common.util';
import { usePagination, createPagination } from '../../shared/composables/usePagination';
import BasePagination from '../../shared/components/BasePagination.vue';

interface TransRecord {
  transNumber: string;
  transTypeDesc: string;
  direction: string;
  amount: string;
  createAt: string;
  [key: string]: unknown;
}

interface TransResponse {
  code: number;
  message: string;
  trans?: {
    size: number;
    current: number;
    total: number;
    pages: number;
    records: TransRecord[];
  };
}

const { pageInit } = usePagination();

const pagination = createPagination<TransRecord, TransResponse>({
  url: '/api/v1/team/trans', 
  size: 10,
  responseHandler(data) {
    if (data.code == 200 && data.trans) {
      pagination.size = data.trans.size;
      pagination.current = data.trans.current;
      pagination.pages = data.trans.pages;
      pagination.records = data.trans.records;
    } 
    if (data.code != 200) {
      console.warn('获取交易流水失败:', data.message || '未知错误');
    }
  },
  errorHandler(error) {
    console.error('加载历史交易流水失败:', error);
  },
});

onMounted(() => {
  pageInit(pagination);
});
</script>

<template>
  <div class="distribution-container">
    <!-- 页面标题头 -->
    <div class="page-header-monolith">
      <div class="title-wrapper">
        <span class="title-anchor"></span>
        <h1 class="main-heading">历史交易</h1>
      </div>
      <p class="header-description">实时查阅每一笔支出、收入信息。</p>
      <div class="header-divider"></div>
    </div>

    <!-- 交易流水表格 -->
    <table class="table table-hover table-borderless align-middle">
      <thead>
        <tr>
          <th class="w-40">流水编号</th>
          <th class="w-20">场景</th>
          <th class="w-20">金额（元）</th>
          <th class="w-20">交易日期</th>
        </tr>
      </thead>
      <!-- 翻页时保留当前行并轻微降低透明度，彻底消除卸载闪烁与高度跳动 -->
      <tbody :style="{ opacity: pagination.loading ? 0.55 : 1, transition: 'opacity 0.15s ease' }">
        <tr v-for="record in pagination.records" :key="record.transNumber">
          <td class="tb-text-secondary">
            <div class="td-content">{{ record.transNumber }}</div>
          </td>
          <td>
            <div class="td-content">{{ record.transTypeDesc }}</div>
          </td>
          <td :class="{ in_money: String(record.direction) === '1' }">
            {{ (String(record.direction) === '1' ? '+' : '-') + record.amount }}
          </td>
          <td class="tb-text-secondary">
            {{ renderDateInChina(record.createAt) }}
          </td>
        </tr>
      </tbody>
    </table>

    <!-- 加载完成且确实无数据时显示空状态 -->
    <div v-if="pagination.initialized && !pagination.loading && pagination.records.length === 0" class="tb-empty-data-wrapper">
      <div class="empty-vector-icon">
        <i class="bi bi-receipt fs-1"></i>
      </div>
      <h4 class="empty-primary-title">未找到交易记录</h4>
      <p class="empty-secondary-desc">当前未检索到任何相关的交易流水。</p>
    </div>

    <!-- 分页器 -->
    <div class="mt-3 mb-5">
      <BasePagination :info="pagination" :pager-count="5" hide-on-single-page/>
    </div>
  </div>
</template>

<style lang="scss">
.distribution-container {
  overflow-x: scroll;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
  padding-top: 48px;
  padding-left: 16px;
  padding-right: 16px;

  @media (max-width: 1400px) {
    padding-left: 20px;
    padding-right: 20px;
  }

  @media (max-width: 576px) {
    padding-left: 12px;
    padding-right: 12px;
  }

  .table {
    --bs-table-bg: #141414 !important;
    --bs-table-color: #f2f3f5 !important;
    border-color: rgba(255, 255, 255, 0.1) !important;
    --bs-table-hover-bg: #000 !important;
    --bs-table-hover-color: #f2f3f5 !important;
    margin-bottom: 0;
    min-width: 800px;
    font-size: 12px;

    thead > tr > th {
      height: 42px;
      vertical-align: middle !important;
      font-weight: 600;
      color: #b5bac1;
      background-color: #2a2a2ab3 !important;
      -webkit-backdrop-filter: blur(12px) !important;
      backdrop-filter: blur(12px) !important;
      padding-left: 12px;
    }

    td {
      height: 42px;
      font-size: 12px;
      padding-left: 12px;
    }

    tr td:first-child {
      border-top-left-radius: 4px;
      border-bottom-left-radius: 4px;
    }

    tr td:last-child {
      border-top-right-radius: 4px;
      border-bottom-right-radius: 4px;
    }

    .td-content {
      -webkit-line-clamp: 1;
      word-break: break-all;
      text-overflow: ellipsis;
      -webkit-box-orient: vertical;
      display: -webkit-box;
      overflow: hidden;
    }

    .tb-text-secondary {
      color: #949ba4;
    }

    .tb-text-remark {
      color: #60646c;
    }

    .in_money {
      color: #d55f6f;
    }
  }

  .w-40 {
    width: 40%;
  }
  .w-20 {
    width: 20%;
  }
  .w-15 {
    width: 15%;
  }

  .tb-empty-data-wrapper {
    min-width: 800px;
    min-height: 360px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 48px 24px;
    width: 100%;
    background: transparent !important;
    border-left: 1px dashed #262626 !important;
    border-right: 1px dashed #262626 !important;
    border-bottom: 1px dashed #262626 !important;
    border-bottom-left-radius: 6px !important;
    border-bottom-right-radius: 6px !important;

    .empty-vector-icon {
      color: #4e5058 !important;
      margin-bottom: 24px;
      transition: color 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s ease;

      &:hover {
        color: #5865f2 !important;
        transform: scale(1.05);
      }
    }

    .empty-primary-title {
      font-size: 15px !important;
      font-weight: 600;
      color: #e3e5e8 !important;
      letter-spacing: 0.5px;
      margin-bottom: 10px !important;
      text-align: center;
    }

    .empty-secondary-desc {
      font-size: 13px;
      color: #a2a5aa !important;
      line-height: 1.6;
      max-width: 360px;
      margin: 0 !important;
      text-align: center;
      letter-spacing: 0.2px;
    }
  }

  .page-header-monolith {
    width: 100%;
    padding: 24px 0 16px 0;
    margin-bottom: 24px;
    background: transparent;

    .title-wrapper {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 8px !important;

      .title-anchor {
        width: 4px;
        height: 20px;
        background-color: #5865f2 !important;
        border-radius: 2px;
        flex-shrink: 0;
      }

      .main-heading {
        font-size: 22px !important;
        font-weight: 700;
        color: #e3e5e8 !important;
        line-height: 1.2;
        letter-spacing: -0.2px;
        margin: 0 !important;

        @media (max-width: 576px) {
          font-size: 18px !important;
        }
      }
    }

    .header-description {
      font-size: 13px;
      line-height: 1.6;
      color: #949ba4 !important;
      max-width: 640px;
      margin: 0 !important;

      @media (max-width: 576px) {
        font-size: 12.5px;
      }
    }

    .header-divider {
      width: 100%;
      height: 1px;
      background-color: #262626 !important;
      border: none;
      margin: 16px 0 0 0 !important;
    }
  }
}
</style>
