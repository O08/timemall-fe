<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useOasisStore } from '../stores/oasis.store';
import { useCommissionStore } from '../stores/commission.store';
import { useDocumentTitle } from '../../shared/composables/useDocumentTitle';
import { useAlert } from '../../shared/composables/useAlert';
import { COMMISSION_TAG_LABEL,  type CommissionItem } from '../types/commission.types';
import TribeHero from './TribeHero.vue';
import CommissionModals from '../components/CommissionModals.vue';
import { CommissionTag } from '../../shared/constants/tm.constant';
import { vThrottleClick } from '../../shared/directives/throttleClick';



const route = useRoute();
const oasisStore = useOasisStore();
const commissionStore = useCommissionStore();
const { showAlert } = useAlert();

const modalsRef = ref<InstanceType<typeof CommissionModals> | null>(null);

const activeHandle = computed(
  () => oasisStore.announce?.handle || String(route.params.oasisHandle ?? '')
);

useDocumentTitle(() =>
  oasisStore.announce?.title ? `${oasisStore.announce.title} - 委托` : undefined
);

const filterOptions = [
  { value: '1', label: '我已接收' },
  { value: '2', label: '最近7天' },
  { value: '3', label: '最近1天' }
];

const statusOptions = [
  { value: CommissionTag.CREATED, label: '待审核' },
  { value: CommissionTag.ADD_TO_NEED_POOL, label: '派发中' },
  { value: CommissionTag.ACCEPT, label: '履约中' },
  { value: CommissionTag.FINISH, label: '已交付' },
  { value: CommissionTag.ABOLISH, label: '已废除' }
];

const sortOptions = [
  { value: '1', label: '最新发布' },
  { value: '2', label: '更早发布' }
];

const currentFilterLabel = computed(
  () => filterOptions.find((item) => item.value === commissionStore.pagination.param.filter)?.label || ''
);

const currentStatusLabel = computed(
  () => statusOptions.find((item) => item.value === commissionStore.pagination.param.tag)?.label || ''
);

const currentSortLabel = computed(
  () => sortOptions.find((item) => item.value === commissionStore.pagination.param.sort)?.label || ''
);

function canAccept(record: CommissionItem): boolean {
  return (
    !oasisStore.isInitiator &&
    (record.tag === CommissionTag.ADD_TO_NEED_POOL ||
      record.tag === CommissionTag.FIND_NEW_SUPPLIER)
  );
}

function canEdit(record: CommissionItem): boolean {
  return (
    oasisStore.isInitiator &&
    (record.tag === CommissionTag.CREATED ||
      record.tag === CommissionTag.ADD_TO_NEED_POOL ||
      record.tag === CommissionTag.FIND_NEW_SUPPLIER)
  );
}

function canAudit(record: CommissionItem): boolean {
  return oasisStore.isInitiator && record.tag === CommissionTag.CREATED;
}

function canDelete(record: CommissionItem): boolean {
  return oasisStore.isInitiator && record.tag === CommissionTag.ABOLISH;
}


function explainTag(tag: string = ''): string {
  return COMMISSION_TAG_LABEL[tag] ?? '未知';
}

async function handleDeleteCard(id: string): Promise<void> {
  try {
    const data = await commissionStore.deleteCommission(id);
    if (data.code !== 200) {
      showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${data.message || '未知错误'}`);
    }
  } catch (err) {
    showAlert(
      `操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
}

// Watch oasisId readiness or tribe switch to initialize commission list
watch(
  () => oasisStore.oasisId,
  (id) => {
    if (id) {
      commissionStore.initList();
    }
  },
  { immediate: true }
);
</script>

<template>
  <TribeHero />

  <div class="commission-toolbar">
    <div class="toolbar-left">
      <div class="search-box">
        <i class="bi bi-search"></i>
        <input v-model.trim="commissionStore.pagination.param.q" type="text" placeholder="搜索任务..." @keyup.enter="commissionStore.searchByKeyword()" />
      </div>

      <div class="filter-group">
        <!-- Advanced Filter -->
        <div class="dropdown">
          <button class="filter-btn" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            <i class="bi bi-funnel"></i>
            <span>{{ currentFilterLabel || '高级筛选' }}</span>
            <i class="bi bi-chevron-down filter-arrow"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-dark">
            <li v-for="item in filterOptions" :key="item.value">
              <div class="dropdown-item" :class="{ selected: commissionStore.pagination.param.filter === item.value }" @click="commissionStore.applyFilter(item.value)">
                <i class="bi bi-check2"></i>{{ item.label }}
              </div>
            </li>
            <template v-if="commissionStore.pagination.param.filter">
              <li><hr class="dropdown-divider" /></li>
              <li>
                <div class="dropdown-item clear-filter" @click="commissionStore.applyFilter('')">
                  <i class="bi bi-x-lg"></i>清除
                </div>
              </li>
            </template>
          </ul>
        </div>

        <!-- Status Filter -->
        <div class="dropdown">
          <button class="filter-btn" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            <i class="bi bi-filter-circle"></i>
            <span>{{ currentStatusLabel || '状态' }}</span>
            <i class="bi bi-chevron-down filter-arrow"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-dark">
            <li v-for="item in statusOptions" :key="item.value">
              <div class="dropdown-item" :class="{ selected: commissionStore.pagination.param.tag === item.value }"
                @click="commissionStore.applyStatusTag(item.value)">
                <i class="bi bi-check2"></i>{{ item.label }}
              </div>
            </li>
            <template v-if="commissionStore.pagination.param.tag">
              <li><hr class="dropdown-divider" /></li>
              <li>
                <div class="dropdown-item clear-filter" @click="commissionStore.applyStatusTag('')">
                  <i class="bi bi-x-lg"></i>清除
                </div>
              </li>
            </template>
          </ul>
        </div>

        <!-- Sort Filter -->
        <div class="dropdown">
          <button class="filter-btn" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            <i class="bi bi-arrow-down-up"></i>
            <span>{{ currentSortLabel || '排序' }}</span>
            <i class="bi bi-chevron-down filter-arrow"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-dark">
            <li v-for="item in sortOptions" :key="item.value">
              <div class="dropdown-item" :class="{ selected: commissionStore.pagination.param.sort === item.value }"
                @click="commissionStore.applySort(item.value)">
                <i class="bi bi-check2"></i>{{ item.label }}
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <button type="button" class="btn-create-commission" @click="modalsRef?.openAddModal()">
      <i class="bi bi-plus-lg"></i>
      <span>发布委托</span>
    </button>
  </div>

  <!--  Commission Card List -->
  <div class="commission-list">
    <div v-for="(record, index) in commissionStore.pagination.records" :key="record.id"
      class="commission-card" :class="`card-status-${record.tag}`" :style="{ '--delay': `${(index % commissionStore.pagination.size) * 0.05}s` }">
      <div class="card-accent"></div>
      <div class="card-content">
        <div class="card-header">
          <div class="header-left">
            <span class="status-badge" :class="`status-${record.tag}`">
              <span class="status-dot"></span>
              <span class="status-text">{{ explainTag(record.tag) }}</span>
            </span>
          </div>
          <div class="header-right">
            <div class="bonus-tag">
              
              <div class="bonus-info">
                <div class="bonus-label">
                  <span class="bonus-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-gem preview-icon"><path d="M10.5 3 8 9l4 13 4-13-2.5-6"/><path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z"/><path d="M2 9h20"/></svg>
                  </span>
                  <span>佣金</span>
                </div>
                <div class="bonus-value">
                  <span class="currency-symbol">¥</span>{{ Number(record.bonus).toFixed(0) }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <a :href="`/${activeHandle}/task/${record.id}`" class="card-title">
          <span class="title-text">{{ record.title }}</span>
          <i class="bi bi-arrow-up-right title-arrow"></i>
        </a>

        <div class="card-footer">
          <div class="footer-meta">
            <div class="meta-avatar">
              <span class="avatar-letter">{{ record.founderName?.charAt(0) || 'U' }}</span>
            </div>
            <div class="meta-text">
              <span class="meta-author">{{ record.founderName }}</span>
              <span class="meta-date">
                <i class="bi bi-clock"></i>
                {{ record.addDate }}
              </span>
            </div>
            <span v-if="record.workerName" class="meta-worker">
              <i class="bi bi-arrow-right-short"></i>
              <span class="worker-badge">
                <i class="bi bi-person-check"></i>
                {{ record.workerName }}
              </span>
            </span>
          </div>

          <div class="card-actions">
            <button v-if="canAccept(record)" type="button" class="action-btn accept" @click="modalsRef?.openAcceptModal(record)">
              <i class="bi bi-file-earmark-plus"></i>
              <span class="action-tooltip">接取任务</span>
            </button>
            <button v-if="canEdit(record)" type="button" class="action-btn edit" @click="modalsRef?.openEditModal(record)">
              <i class="bi bi-pencil"></i>
              <span class="action-tooltip">编辑</span>
            </button>
            <button v-if="canAudit(record)" type="button" class="action-btn audit" @click="modalsRef?.openAuditModal(record)">
              <i class="bi bi-shield-shaded"></i>
              <span class="action-tooltip">审核</span>
            </button>
            <button v-if="canDelete(record)" type="button" class="action-btn delete" v-throttle-click="()=>handleDeleteCard(record.id)">
              <i class="bi bi-trash3"></i>
              <span class="action-tooltip">删除</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="!commissionStore.pagination.loading && commissionStore.pagination.records.length === 0" class="commission-empty" >
      <div class="empty-visual">
        <div class="empty-circle"></div>
        <div class="empty-ring"></div>
        <i class="bi bi-inbox"></i>
      </div>
      <h3>暂无委托</h3>
      <p>未找到相关委托任务</p>
      <button type="button" class="btn-empty-create" @click="modalsRef?.openAddModal()">
        <i class="bi bi-plus-lg"></i> 立即发布
      </button>
    </div>
  </div>

  <!-- Load More -->
  <div v-if="commissionStore.pagination.records.length > 0" class="commission-load-more">
    <button v-if="commissionStore.hasMore || commissionStore.pagination.loading" @click="commissionStore.loadMore()" type="button" class="btn-load-more"  :disabled="commissionStore.pagination.loading">
      <template v-if="commissionStore.pagination.loading">
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        <span>加载中...</span>
      </template>
      <template v-else>
        <span>加载更多</span>
        <span class="load-more-count">
          ({{ commissionStore.pagination.records.length }} / {{ commissionStore.total }})
        </span>
        <i class="bi bi-chevron-down"></i>
      </template>
    </button>

    <div v-else class="no-more-tip">
        已经到底，没有更多数据了～
    </div>
  </div>

  <CommissionModals ref="modalsRef" />
</template>

<style scoped lang="scss">
/* ===== Toolbar ===== */
.commission-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  gap: 16px;
  flex-wrap: wrap;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  flex: 1;
}

.search-box {
  display: flex;
  align-items: center;
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 8px;
  padding: 0 12px;
  min-width: 200px;
  max-width: 347px;
  width: 100%;
  transition: border-color 0.2s, box-shadow 0.2s;

  &:focus-within {
    border-color: #60a5fa;
    box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb), 0.15);
  }

  i {
    color: #666;
    font-size: 14px;
  }

  input {
    background: transparent;
    border: none;
    outline: none;
    color: #fff;
    padding: 10px 8px;
    width: 100%;
    font-size: 13px;

    &::placeholder {
      color: #666;
    }
  }
}

.filter-group {
  display: flex;
  gap: 8px;
}

.filter-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #a1a1aa;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.25s;

  &:hover {
    background: rgba(255, 255, 255, 0.06);
    border-color: rgba(255, 255, 255, 0.18);
    color: #fff;
  }

  &.active {
    background: rgba(59, 130, 246, 0.12);
    border-color: rgba(59, 130, 246, 0.4);
    color: #60a5fa;

    .filter-arrow {
      color: #60a5fa;
    }
  }

  i:first-child {
    font-size: 13px;
  }

  .filter-arrow {
    font-size: 10px;
    color: #52525b;
    margin-left: 2px;
    transition: transform 0.2s, color 0.2s;
  }

  &[aria-expanded='true'] .filter-arrow {
    transform: rotate(180deg);
  }
}

.dropdown-menu-dark {
  background: #1f1f1f;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 6px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
  min-width: 160px;
  margin-top: 6px !important;

  li:not(:first-child) .dropdown-item {
    margin-top: 2px;
  }

  .dropdown-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    font-size: 13px;
    color: #a1a1aa;
    border-radius: 8px;
    transition: all 0.15s;

    i.bi-check2 {
      font-size: 14px;
      color: transparent;
      transition: color 0.15s;
    }

    &:hover {
      background: rgba(255, 255, 255, 0.06);
      color: #fff;
    }

    &.selected {
      color: #60a5fa;
      background: rgba(59, 130, 246, 0.1);

      i.bi-check2 {
        color: #60a5fa;
      }
    }

    &.clear-filter {
      color: #f87171;

      i {
        font-size: 12px;
        color: #f87171;
      }

      &:hover {
        background: rgba(239, 68, 68, 0.12);
      }
    }
  }

  .dropdown-divider {
    border-color: rgba(255, 255, 255, 0.08);
    margin: 6px 0;
  }
}

.btn-create-commission {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: linear-gradient(135deg, var(--bs-primary), #0a58ca);
  border: none;
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(var(--bs-primary-rgb), 0.4);
  }

  i {
    font-size: 14px;
  }
}

/* ===== Card List ===== */
.commission-list {
  padding: 16px 24px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.commission-card {
  display: flex;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  animation: fadeInUp 0.4s ease forwards;
  animation-delay: var(--delay, 0s);
  opacity: 0;
  position: relative;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, transparent 0%, rgba(255, 255, 255, 0.02) 100%);
    opacity: 0;
    transition: opacity 0.3s;
    pointer-events: none;
  }

  &:hover {
    border-color: rgba(255, 255, 255, 0.12);
    transform: translateY(-4px);
    box-shadow:
      0 16px 40px rgba(0, 0, 0, 0.35),
      0 0 0 1px rgba(255, 255, 255, 0.05) inset;

    &::before {
      opacity: 1;
    }

    .card-accent {
      width: 6px;
    }

    .card-title {
      color: #60a5fa;

      .title-arrow {
        opacity: 1;
        transform: translate(0, 0);
      }
    }
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-accent {
  width: 4px;
  flex-shrink: 0;
  transition: width 0.3s ease;
  position: relative;

  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    transform: translateY(-50%);
    width: 100%;
    height: 60%;
    filter: blur(8px);
    opacity: 0.5;
  }
}

.card-status-1 .card-accent {
  background: linear-gradient(180deg, #fbbf24, #f59e0b);
  &::after {
    background: #fbbf24;
  }
}

.card-status-2 .card-accent {
  background: linear-gradient(180deg, #3b82f6, #2563eb);
  &::after {
    background: #3b82f6;
  }
}

.card-status-4 .card-accent {
  background: linear-gradient(180deg, #22c55e, #16a34a);
  &::after {
    background: #22c55e;
  }
}

.card-status-5 .card-accent {
  background: linear-gradient(180deg, #6b7280, #4b5563);
  &::after {
    background: #6b7280;
  }
}

.card-status-6 .card-accent {
  background: linear-gradient(180deg, #8b5cf6, #7c3aed);
  &::after {
    background: #8b5cf6;
  }
}

.card-status-7 .card-accent {
  background: linear-gradient(180deg, #06b6d4, #0891b2);
  &::after {
    background: #06b6d4;
  }
}

.card-content {
  flex: 1;
  padding: 22px 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.header-left {
  display: flex;
  align-items: center;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  backdrop-filter: blur(8px);

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    animation: pulse-dot 2s ease-in-out infinite;
    box-shadow: 0 0 8px currentColor;
  }

  .status-text {
    text-transform: uppercase;
  }
}

@keyframes pulse-dot {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.6;
    transform: scale(0.85);
  }
}

.status-1 {
  background: rgba(251, 191, 36, 0.15);
  color: #fbbf24;
}

.status-2 {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
}

.status-4 {
  background: rgba(34, 197, 94, 0.15);
  color: #4ade80;
}

.status-5 {
  background: rgba(107, 114, 128, 0.15);
  color: #9ca3af;
}

.status-6 {
  background: rgba(139, 92, 246, 0.15);
  color: #a78bfa;
}

.status-7 {
  background: rgba(6, 182, 212, 0.15);
  color: #22d3ee;
}

.bonus-tag {
  padding: 5px 8px;
  background: #2d2c2ce6;
  border-radius: 6px;

  .bonus-icon {
    width: 14px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    color: #71717a;
  }

  .bonus-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .bonus-label {
    font-size: 12px;
    color: #71717a;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    display: flex;
    gap: 4px;
  }

  .bonus-value {
    font-size: 15px;
    font-weight: 800;
    color: #fbbf24;
    line-height: 1.1;
    font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
    letter-spacing: -0.02em;
  }
  .currency-symbol {
    font-size: 12px;
    font-weight: 600;
    margin-right: 2px;
    opacity: 0.9;
  }
}

.card-title {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 16px;
  font-weight: 500;
  color: #e4e4e7;
  text-decoration: none;
  line-height: 1.65;
  transition: color 0.25s;

  .title-text {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-all;
  }

  .title-arrow {
    flex-shrink: 0;
    font-size: 14px;
    color: #60a5fa;
    opacity: 0;
    transform: translate(-4px, 4px);
    transition: all 0.25s ease;
  }
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  margin-top: auto;
}

.footer-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: #71717a;
  flex-wrap: wrap;
}

.meta-avatar {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border-radius: 10px;

  .avatar-letter {
    font-size: 14px;
    font-weight: 700;
    color: #fff;
    text-transform: uppercase;
  }
}

.meta-text {
  display: flex;
  flex-direction: column;
  gap: 2px;

  .meta-author {
    color: #d4d4d8;
    font-weight: 500;
    font-size: 13px;
  }

  .meta-date {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: #52525b;

    i {
      font-size: 10px;
    }
  }
}

.meta-worker {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #52525b;

  .bi-arrow-right-short {
    font-size: 16px;
  }

  .worker-badge {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 5px 12px;
    background: rgba(34, 197, 94, 0.12);
    border-radius: 20px;
    color: #4ade80;
    font-size: 11px;
    font-weight: 500;

    i {
      font-size: 12px;
    }
  }
}

.card-actions {
  display: flex;
  gap: 6px;
}

.action-btn {
  position: relative;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  color: #71717a;
  cursor: pointer;
  transition: all 0.25s ease;

  i {
    font-size: 14px;
    transition: transform 0.2s;
  }

  .action-tooltip {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 50%;
    transform: translateX(-50%) translateY(4px);
    padding: 6px 10px;
    background: #27272a;
    border: 1px solid #3f3f46;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 500;
    color: #e4e4e7;
    white-space: nowrap;
    opacity: 0;
    visibility: hidden;
    transition: all 0.2s;
    pointer-events: none;

    &::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border: 5px solid transparent;
      border-top-color: #3f3f46;
    }
  }

  &:hover {
    transform: translateY(-2px);

    i {
      transform: scale(1.1);
    }

    .action-tooltip {
      opacity: 1;
      visibility: visible;
      transform: translateX(-50%) translateY(0);
    }
  }

  &.accept:hover {
    background: rgba(34, 197, 94, 0.15);
    border-color: rgba(34, 197, 94, 0.4);
    color: #4ade80;
    box-shadow: 0 4px 12px rgba(34, 197, 94, 0.2);
  }

  &.edit:hover {
    background: rgba(59, 130, 246, 0.15);
    border-color: rgba(59, 130, 246, 0.4);
    color: #60a5fa;
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
  }

  &.audit:hover {
    background: rgba(139, 92, 246, 0.15);
    border-color: rgba(139, 92, 246, 0.4);
    color: #a78bfa;
    box-shadow: 0 4px 12px rgba(139, 92, 246, 0.2);
  }

  &.delete:hover {
    background: rgba(239, 68, 68, 0.15);
    border-color: rgba(239, 68, 68, 0.4);
    color: #f87171;
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2);
  }
}

/* ===== Empty State ===== */
.commission-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100px 40px;
  text-align: center;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.02) 0%, rgba(59, 130, 246, 0.02) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
}

.empty-visual {
  position: relative;
  width: 140px;
  height: 140px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 28px;

  .empty-circle {
    position: absolute;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: linear-gradient(135deg, #1f1f1f, #171717);
  }

  .empty-ring {
    position: absolute;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2px dashed #60a5fa;
    animation: spin 20s linear infinite;
  }

  i {
    position: relative;
    font-size: 56px;
    color: #60a5fa;
    animation: floatIcon 3s ease-in-out infinite;
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes floatIcon {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

.commission-empty h3 {
  font-size: 22px;
  font-weight: 600;
  color: #d4d4d8;
  margin-bottom: 8px;
}

.commission-empty p {
  font-size: 14px;
  color: #71717a;
  margin-bottom: 28px;
}

.btn-empty-create {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border: none;
  border-radius: 12px;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s;

  i {
    font-size: 18px;
  }

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 10px 30px rgba(59, 130, 246, 0.35);
  }
}

/* ===== Responsive ===== */
@media (max-width: 768px) {
  .commission-toolbar {
    padding: 24px 16px;
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar-left {
    flex-direction: column;
    align-items: stretch;
  }

  .search-box {
    max-width: 100%;
    min-width: auto;
  }

  .filter-group {
    justify-content: flex-start;
    padding-bottom: 4px;

    &::-webkit-scrollbar {
      height: 0;
    }
  }

  .btn-create-commission {
    width: 100%;
    justify-content: center;
  }

  .commission-list {
    padding: 12px 16px 16px;
  }

  .commission-card {
    border-radius: 14px;
  }

  .card-content {
    padding: 12px 12px;
    gap: 12px;
  }

  .card-header {
    flex-wrap: wrap;
    gap: 12px;
  }

  .card-title {
    font-size: 15px;

    .title-arrow {
      display: none;
    }
  }

  .card-footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    padding-top: 12px;
  }

  .footer-meta {
    width: 100%;
    font-size: 10px;
    gap: 8px;
  }

  .card-actions {
    align-self: flex-end;
  }

  .action-btn {
    width: 40px;
    height: 40px;
    border-radius: 12px;

    i {
      font-size: 16px;
    }

    .action-tooltip {
      display: none;
    }
  }
}

@media (max-width: 576px) {
  .filter-btn span {
    display: none;
  }
}
// load more
.commission-load-more {
  display: flex;
  justify-content: center;
  padding: 8px 24px 32px;
}

.btn-load-more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 220px;
  padding: 12px 28px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  color: #e4e4e7;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s ease;

  &:hover:not(:disabled) {
    background: rgba(59, 130, 246, 0.12);
    border-color: rgba(59, 130, 246, 0.4);
    color: #60a5fa;
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .load-more-count {
    font-size: 12px;
    color: #71717a;
    font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  }

  i {
    font-size: 12px;
    transition: transform 0.2s ease;
  }

  &:hover:not(:disabled) i {
    transform: translateY(2px);
  }
}

.no-more-tip {
  font-size: 13px;
  color: #52525b;
  padding: 8px 0;
}

@media (max-width: 768px) {
  .commission-load-more {
    padding: 8px 16px 24px;
  }

  .btn-load-more {
    width: 100%;
  }
}
</style>