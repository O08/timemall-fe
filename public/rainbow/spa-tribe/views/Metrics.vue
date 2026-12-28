<script setup lang="ts">

import { ref, watch } from 'vue';
import { useOasisStore } from '../stores/oasis.store';
import { useDocumentTitle } from '../../shared/composables/useDocumentTitle';
import { useAlert } from '../../shared/composables/useAlert';
import { oasisApi } from '../../shared/api/oasis.api';
import { vThrottleClick } from '../../shared/directives/throttleClick';



interface MetricRecord {
  item: string;
  val: number | string;
}

const oasisStore = useOasisStore();
const { showAlert } = useAlert();

useDocumentTitle(() =>
  oasisStore.announce?.title ? `${oasisStore.announce.title} - 运营数据` : undefined
);

const records = ref<MetricRecord[]>([]);
const loading = ref(false);
const refreshing = ref(false);

// 仅做基础数字千分位格式化，不强行加单位或篡改小数位
function formatDisplayValue(val: number | string): string {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return num.toLocaleString('zh-CN', {
    maximumFractionDigits: 2
  });
}


async function loadMetrics(oasisId: string): Promise<void> {
  if (!oasisId) return;
  loading.value = true;
  try {
    const res = await oasisApi.fetchOasisValueIndex(oasisId);
    if (res.data.code === 200 && res.data.index) {
      records.value = res.data.index.records ?? [];
    }
  } finally {
    loading.value = false;
  }
}

async function handleRefresh(): Promise<void> {
  const id = oasisStore.oasisId;
  if (!id || refreshing.value) return;

  refreshing.value = true;
  try {
    const res = await oasisApi.calculateOasisIndex(id);
    if (res.data.code === 200) {
      await loadMetrics(id);
    } else {
      showAlert(res.data.message || '刷新失败');
    }
  } catch (err) {
    showAlert(err instanceof Error ? err.message : '刷新失败，请稍后重试');
  } finally {
    refreshing.value = false;
  }
}

watch(
  () => oasisStore.oasisId,
  (id) => {
    if (id) loadMetrics(id);
  },
  { immediate: true }
);
</script>

<template>
  <section class="section-data-overview">
    <!-- 顶部栏 -->
    <div class="data-section-header">
      <div class="header-left">
        <div class="header-title-group">
          <h5>运营数据</h5>
        </div>
        <span class="header-subtitle">部落核心指标一览</span>
      </div>

      <button type="button" class="btn-refresh" :disabled="refreshing || loading" v-throttle-click="handleRefresh">
        <i class="bi bi-arrow-repeat" :class="{ 'is-spinning': refreshing }"></i>
        <span>{{ refreshing ? '刷新中...' : '刷新' }}</span>
      </button>
    </div>

    <!-- 骨架屏 -->
    <div v-if="loading && records.length === 0" class="data-grid">
      <div v-for="n in 6" :key="n" class="data-card skeleton-card">
        <div class="skeleton-line label-skel"></div>
        <div class="skeleton-line val-skel"></div>
      </div>
    </div>
    <div v-else-if="records.length > 0" class="data-grid">
      <div v-for="(record, index) in records" :key="`${record.item}-${index}`" class="data-card" :style="{ '--i': index }" >
        <div class="card-header-row">
          <span class="card-label" :title="record.item">{{ record.item }}</span>
          <span class="card-index">{{ String(index + 1).padStart(2, '0') }}</span>
        </div>
        <div class="card-value" :class="{ 'is-zero': Number(record.val) === 0 }">
          {{ formatDisplayValue(record.val) }}
        </div>
      </div>
    </div>
    <!-- 空状态 -->
    <div v-else class="empty-state">
      <div class="empty-animation">
        <div class="pulse-ring"></div>
        <div class="pulse-ring delay-1"></div>
        <div class="pulse-ring delay-2"></div>
        <div class="empty-icon">
          <i class="bi bi-graph-up-arrow"></i>
        </div>
      </div>
      <h4>暂无数据</h4>
      <p>点击右上角刷新查看最新数据</p>
    </div>
  </section>
</template>

<style scoped lang="scss">
.section-data-overview {
  padding-bottom: 24px;
}

/* 顶部栏 */
.data-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 20px 24px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
}

.header-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.header-title-group {
  display: flex;
  align-items: center;
  gap: 10px;

  h5 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: #f4f4f5;
  }
}

.header-subtitle {
  font-size: 13px;
  color: #71717a;
}

.btn-refresh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  color: #e4e4e7;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.16);
    color: #ffffff;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  i.is-spinning {
    animation: spinIcon 0.8s linear infinite;
  }
}

@keyframes spinIcon {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 卡片网格 */
.data-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}

.data-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 116px;
  padding: 22px 24px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.015) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
  animation: fadeUp 0.3s ease forwards;
  animation-delay: calc(var(--i) * 0.03s);
  opacity: 0;
  transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.045);
    border-color: rgba(255, 255, 255, 0.15);
    transform: translateY(-2px);

    .card-index {
      color: #a1a1aa;
    }
  }
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.card-label {
  font-size: 13px;
  font-weight: 500;
  color: #a1a1aa;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-index {
  font-size: 11px;
  font-family: 'SF Mono', 'Monaco', monospace;
  color: #52525b;
  flex-shrink: 0;
  transition: color 0.2s ease;
}

.card-value {
  font-size: 24px;
  font-weight: 700;
  color: #ffffff;
  font-family: 'SF Mono', 'Monaco', monospace;
  line-height: 1.15;
  letter-spacing: -0.02em;
  word-break: break-all;

  &.is-zero {
    color: #71717a;
  }
}

/* 骨架屏 */
.skeleton-card {
  opacity: 1;
  animation: none;
}

.skeleton-line {
  background: rgba(255, 255, 255, 0.06);
  border-radius: 6px;
  animation: pulse 1.5s ease-in-out infinite;
}

.label-skel {
  width: 60%;
  height: 14px;
  margin-bottom: 20px;
}

.val-skel {
  width: 45%;
  height: 30px;
}

@keyframes pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.9; }
}


/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.02) 0%, rgba(59, 130, 246, 0.02) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  text-align: center;
}

.empty-animation {
  position: relative;
  width: 120px;
  height: 120px;
  margin-bottom: 28px;
}

.pulse-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  border: 2px solid rgba(59, 130, 246, 0.3);
  border-radius: 50%;
  animation: pulseRing 2s ease-out infinite;
}

.pulse-ring.delay-1 {
  animation-delay: 0.5s;
}

.pulse-ring.delay-2 {
  animation-delay: 1s;
}

@keyframes pulseRing {
  0% {
    transform: translate(-50%, -50%) scale(0.6);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.4);
    opacity: 0;
  }
}

.empty-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, rgba(59, 130, 246, 0.15), rgba(59, 130, 246, 0.05));
  border-radius: 50%;
}

.empty-icon i {
  font-size: 36px;
  color: #60a5fa;
  opacity: 0.8;
}

.empty-state h4 {
  font-size: 20px;
  font-weight: 600;
  color: #a1a1aa;
  margin-bottom: 10px;
}

.empty-state p {
  font-size: 14px;
  color: #71717a;
  max-width: 300px;
  margin-bottom: 24px;
}

@media (max-width: 1399.98px) {
  .data-grid{
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }
  .card-value{
    font-size: 20px;
  }
  .data-card{
    min-height: 78px;
    padding: 12px;
  }
}

@media (max-width: 767px) {
  .data-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .data-section-header {
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
    padding: 16px;
  }

  .btn-refresh {
    justify-content: center;
  }

  .empty-state {
    padding: 60px 24px;
    border-radius: 20px;
  }

  .empty-animation {
    width: 100px;
    height: 100px;
  }

  .empty-icon {
    width: 64px;
    height: 64px;
  }

  .empty-icon i {
    font-size: 28px;
  }
}
</style>
