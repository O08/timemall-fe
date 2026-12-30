<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, useId } from 'vue';
import { Modal } from 'bootstrap';
import { useOasisStore } from '../stores/oasis.store';
import { useUserStore } from '../../shared/stores/user.store';
import { useDocumentTitle } from '../../shared/composables/useDocumentTitle';
import { useAlert } from '../../shared/composables/useAlert';
import { membershipApi } from '../api/membership.api';
import { renderDateInChina } from '../../shared/utils/common.util';
import { OrderStatusEnum } from '../../shared/constants/tm.constant';
import { vThrottleClick } from '../../shared/directives/throttleClick';



interface OrderSummaryItem {
  orderId: string;
  buyerName: string;
  buyerAvatar?: string;
  cardType: string;
  tierName: string;
  total: number | string;
  status: string;
}

interface OrderDetailItem {
  orderId?: string;
  orderNo?: string;
  cardType?: string;
  status?: string;
  createAt?: string;
  buyerName?: string;
  sellerAvatar?: string;
  sellerUserId?: string;
  tierThumbnail?: string;
  total?: number | string;
  tierName?: string;
  tierDescription?: string;
}

const oasisStore = useOasisStore();
const userStore = useUserStore();
const { showAlert } = useAlert();
const refundModalInsId = useId();

// 声明式同步浏览器标题
useDocumentTitle(() =>
  oasisStore.announce?.title ? `${oasisStore.announce.title} - 会员订阅记录` : undefined
);

const searchQuery = ref('');
const records = ref<OrderSummaryItem[]>([]);
const loading = ref(false);
const submitting = ref(false);

const orderDetail = ref<OrderDetailItem>({});
const refundForm = reactive({
  orderId: '',
  orderNo: '',
  tierName: '',
  total: '' as string | number,
  term: ''
});

// 原生 Bootstrap Modal 实例
const detailModalEl = ref<HTMLElement | null>(null);
const refundModalEl = ref<HTMLElement | null>(null);
let detailModal: Modal | null = null;
let refundModal: Modal | null = null;

onMounted(() => {
  if (detailModalEl.value) detailModal = new Modal(detailModalEl.value);
  if (refundModalEl.value) refundModal = new Modal(refundModalEl.value);
});

onBeforeUnmount(() => {
  detailModal?.dispose();
  refundModal?.dispose();
});

const defaultAvatarImage = computed(() => userStore.defaultAvatarImage);

function handleAvatarError(event: Event): void {
  const target = event.target as HTMLImageElement | null;
  if (target) {
    target.src = defaultAvatarImage.value;
  }
}

function markImageBroken(event: Event): void {
  const target = event.target as HTMLElement | null;
  target?.classList.add('is-broken');
}

const ORDER_STATUS_LABEL: Record<string, string> = {
  [OrderStatusEnum.CREATING]: '订单创建中',
  [OrderStatusEnum.CREATED]: '已创建订单',
  [OrderStatusEnum.PAID]: '支付成功',
  [OrderStatusEnum.SHIPPED]: '已发货',
  [OrderStatusEnum.COMPLETED]: '履约完成',
  [OrderStatusEnum.CANCELLED]: '已取消',
  [OrderStatusEnum.FAIL]: '失败',
  [OrderStatusEnum.INVALID]: '失效',
  [OrderStatusEnum.REFUNDED]: '已退款'
};

const ORDER_STATUS_CLASS: Record<string, string> = {
  '1': 'status-pending',
  '2': 'status-paid',
  '3': 'status-cancelled',
  '8': 'status-refunded'
};

function explainOrderStatus(status: string = ''): string {
  return ORDER_STATUS_LABEL[status] ?? '未知';
}


function getStatusClass(status: string = ''): string {
  return ORDER_STATUS_CLASS[status] ?? 'status-pending';
}

function notifyError(msg?: string): void {
  showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${msg || '未知错误'}`);
}

// ===== 数据加载与弹窗操作 =====
async function loadOrders(): Promise<void> {
  const id = oasisStore.oasisId;
  if (!id) return;

  loading.value = true;
  try {
    const res = await membershipApi.fetchMembershipOrders(id, searchQuery.value);
    if (res.data.code === 200 && res.data.order) {
      records.value = res.data.order.records ?? [];
    }
  } finally {
    loading.value = false;
  }
}

async function openOrderDetail(orderId: string): Promise<void> {
  if (!orderId || submitting.value) return;
  submitting.value = true;
  try {
    const res = await membershipApi.fetchMembershipOrderDetail(orderId);
    if (res.data.code === 200 && res.data.order) {
      orderDetail.value = res.data.order;
      detailModal?.show();
    } else {
      notifyError(res.data.message);
    }
  } catch (err) {
    notifyError(err instanceof Error ? err.message : String(err));
  } finally {
    submitting.value = false;
  }
}

function openRefundModal(order: OrderDetailItem): void {
  if (!order.orderId) return;
  refundForm.orderId = order.orderId;
  refundForm.orderNo = order.orderNo ?? '';
  refundForm.tierName = order.tierName ?? '';
  refundForm.total = order.total ?? '';
  refundForm.term = '';

  detailModal?.hide();
  refundModal?.show();
}

function closeRefundModal(): void {
  refundModal?.hide();
  detailModal?.show();
}

async function submitRefund(): Promise<void> {
  if (!refundForm.term.trim() || submitting.value) return;
  submitting.value = true;
  try {
    const res = await membershipApi.refundMembershipOrder({
      orderId: refundForm.orderId,
      term: refundForm.term.trim()
    });
    if (res.data.code === 200) {
      orderDetail.value.status = OrderStatusEnum.REFUNDED;
      const target = records.value.find((item) => item.orderId === refundForm.orderId);
      if (target) {
        target.status = OrderStatusEnum.REFUNDED;
      }
      closeRefundModal();
    } else {
      notifyError(res.data.message);
    }
  } catch (err) {
    notifyError(err instanceof Error ? err.message : String(err));
  } finally {
    submitting.value = false;
  }
}

// 监听部落 ID 就绪或切换部落时加载订单列表
watch(
  () => oasisStore.oasisId,
  (id) => {
    if (id) {
      searchQuery.value = '';
      loadOrders();
    }
  },
  { immediate: true }
);
</script>

<template>
    <section class="section-order-grid">
      <div class="order-section-header">
        <div class="section-title-area">
          <h5>订阅订单</h5>
          <span class="order-count">{{ records.length }} 条记录</span>
        </div>
        <div class="search-toolbar">
          <div class="tb-search">
            <div class="tb-search-group">
              <i class="bi bi-search"></i>
              <input v-model.trim="searchQuery" type="text" class="input_search" placeholder="搜索订单..." autocomplete="off" @keyup.enter="loadOrders" />
            </div>
          </div>
        </div>
      </div>

      <!-- 订单卡片网格 -->
      <div v-if="records.length > 0" class="order-grid">
        <div v-for="(record, index) in records" :key="record.orderId" class="order-card"
          :style="{ '--delay': `${index * 0.06}s` }"
          v-throttle-click="() => openOrderDetail(record.orderId)">
          <div class="order-card-header">
            <div class="buyer-block">
              <div class="buyer-avatar-sm">
                <img :src="record.buyerAvatar || defaultAvatarImage" :alt="record.buyerName" @error.once="handleAvatarError"/>
              </div>
              <div class="buyer-meta">
                <div class="buyer-name-sm ellipsis-1">{{ record.buyerName }}</div>
              </div>
            </div>
            <div class="order-badges">
              <span class="card-type-badge" :class="record.cardType === 'monthly' ? 'monthly' : 'yearly'">
                {{ record.cardType === 'monthly' ? '月卡' : '年卡' }}
              </span>
            </div>
          </div>

          <div class="order-card-body">
            <div class="tier-name ellipsis-2">{{ record.tierName }}</div>
          </div>

          <div class="order-card-footer">
            <div class="order-amount">
              <span class="amount-label">订单金额</span>
              <div class="amount-value">
                <span class="currency">¥</span>
                <span class="number">{{ record.total }}</span>
              </div>
            </div>
            <div class="order-status-wrap">
              <span class="status-dot" :class="getStatusClass(record.status)"></span>
              <span class="status-text">{{ explainOrderStatus(record.status) }}</span>
            </div>
          </div>

          <div class="order-card-action">
            <span class="view-link">查看详情 <i class="bi bi-arrow-right"></i></span>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else-if="!loading" class="order-empty-state">
        <div class="empty-visual">
          <div class="empty-ring-outer"></div>
          <div class="empty-ring-middle"></div>
          <div class="empty-ring-inner"></div>
          <div class="empty-icon-box">
            <i class="bi bi-receipt"></i>
          </div>
        </div>
        <h4>无订阅数据</h4>
        <p>未找到会员订阅相关的订单记录</p>
      </div>
    </section>

    <!-- 订单退款模态框 -->
    <div ref="refundModalEl" class="modal fade dcModal" data-bs-backdrop="static" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content text-color-dark">
          <div class="modal-header">
            <h1 class="modal-title">订单退款</h1>
            <button type="button" class="btn-close btn-close-white" aria-label="Close" @click="closeRefundModal"></button>
          </div>
          <div class="modal-body d-flex justify-content-center border-0">
            <form class="w-100" @submit.prevent="submitRefund">
              <div class="mt-0">
                <label :for="`${refundModalInsId}-refund_order_id`" class="form-label">订单</label>
                <input :id="`${refundModalInsId}-refund_order_id`" :value="refundForm.orderNo" type="text" readonly disabled class="form-control">
              </div> 
              <div class="mt-3">
                <label :for="`${refundModalInsId}-refund_order_tierName`" class="form-label">商品</label>
                <input :id="`${refundModalInsId}-refund_order_tierName`" :value="refundForm.tierName" type="text" readonly disabled class="form-control">
              </div> 
              <div class="mt-3">
                <label :for="`${refundModalInsId}-refund_order_money`" class="form-label">金额（元）</label>
                <input :id="`${refundModalInsId}-refund_order_money`" :value="refundForm.total" type="text" readonly disabled class="form-control">
              </div> 
              <div class="mt-3">
                <label :for="`${refundModalInsId}-input_refund_term`" class="form-label">填写“我支持退款”进行退款授权</label>
                <input :id="`${refundModalInsId}-input_refund_term`" v-model.trim="refundForm.term" maxlength="5" type="text" class="form-control" placeholder="我支持退款"/>
              </div>
              <button type="submit" class="btn btn-action-submit mt-5 w-100" :disabled="!refundForm.term || submitting">
                {{ submitting ? '提交中...' : '提交' }}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- 订单详情模态框 -->
    <div ref="detailModalEl" class="modal fade order-detail-modal" data-bs-backdrop="static" tabindex="-1">
      <div class="modal-dialog modal-dialog-top-right mobile-full-screen-modal modal-dialog-scrollable">
        <div class="modal-content text-color-dark">
          <div class="modal-header border-0">
            <div class="w-100">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h1 class="modal-title fs-5">订单-{{ orderDetail.orderNo }}</h1>
                <button type="button" class="btn-close" aria-label="Close" @click="detailModal?.hide()"></button>
              </div>
              <div class="small-info">
                <span class="modal-release-reminder">
                  {{ orderDetail.cardType === 'monthly' ? '月卡' : '年卡' }}
                </span>
                <span class="order-status ms-2">{{ explainOrderStatus(orderDetail.status) }}</span>
                <span class="ms-2">{{ renderDateInChina(orderDetail.createAt) }}</span>
              </div>
            </div>
          </div>

          <div class="modal-body">
            <div class="buyer-info">
              <div class="buyer-avatar">
                <img :src="orderDetail.sellerAvatar || defaultAvatarImage" :alt="orderDetail.buyerName" @error.once="handleAvatarError" />
              </div>
              <div class="buyer-name mt-2">{{ orderDetail.buyerName }}</div>
              <div class="buyer-contact-info">
                <a  target="_blank" :href="`/messages/${orderDetail.sellerUserId}`">
                  <div class="contact-item btn-cta-primary">联系商家</div>
                </a>
                <button v-if="orderDetail.status === '2' && oasisStore.isInitiator" type="button" class="contact-item btn-cta-primary" @click="openRefundModal(orderDetail)">
                  订单退款
                </button>
              </div>
            </div>

            <div class="product-info">
              <div class="product-core">
                <div class="product-thumbnail">
                  <img :src="orderDetail.tierThumbnail" @error="markImageBroken" :alt="orderDetail.tierName" />
                  <div class="thumbnail-placeholder">
                    <i class="bi bi-image"></i>
                  </div>
                </div>
                <div class="d-flex align-items-center" style="height: 48px">
                  <div class="price-wrapper">
                    <span class="price-unit">¥</span>
                    <span class="price-value">{{ orderDetail.total }}</span>
                  </div>
                </div>
                <div style="font-weight: 500; word-break: break-all">{{ orderDetail.tierName }}</div>
              </div>
            </div>

            <div class="product-info border-0">
              <div class="product-info__desc">
                {{ orderDetail.tierDescription }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
</template>

<style scoped lang="scss">
a {
  text-decoration: none;
}

.ellipsis-1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ellipsis-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.modal-title{
  font-size: 16px;
}

/* ===== 订单区域布局 ===== */
.section-order-grid {
  padding-bottom: 24px;
}

.order-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.section-title-area {
  display: flex;
  align-items: baseline;
  gap: 12px;

  h5 {
    font-size: 18px;
    font-weight: 600;
    color: #e4e4e7;
    margin: 0;
  }
}

.order-count {
  font-size: 12px;
  color: #71717a;
  background: rgba(255, 255, 255, 0.05);
  padding: 4px 10px;
  border-radius: 20px;
}

/* 搜索框 */
.search-toolbar {
  flex-shrink: 0;
}

.tb-search-group {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 0 14px;
  min-height: 40px;
  min-width: 200px;
  transition: all 0.2s ease;

  &:focus-within {
    border-color: rgba(16, 185, 129, 0.5);
    background: rgba(16, 185, 129, 0.05);
  }

  i {
    color: #52525b;
    font-size: 14px;
  }

  .input_search {
    all: unset;
    flex: 1;
    padding: 8px 10px;
    color: #e4e4e7;
    font-size: 13px;

    &::placeholder {
      color: #52525b;
    }
  }
}

/* ===== 订单网格与卡片 ===== */
.order-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.order-card {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
  padding: 20px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  animation: cardFadeIn 0.4s ease forwards;
  animation-delay: var(--delay, 0s);
  opacity: 0;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, #10b981, #059669);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.3s ease;
  }

  &:hover {
    transform: translateY(-4px);
    border-color: rgba(16, 185, 129, 0.3);
    box-shadow:
      0 16px 40px rgba(0, 0, 0, 0.35),
      0 0 0 1px rgba(16, 185, 129, 0.1);

    &::before {
      transform: scaleX(1);
    }

    .view-link {
      color: #10b981;

      i {
        transform: translateX(4px);
      }
    }

    .buyer-avatar-sm img {
      transform: scale(1.08);
      border-color: rgba(16, 185, 129, 0.4);
    }
  }
}

@keyframes cardFadeIn {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.order-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.buyer-block {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.buyer-avatar-sm {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 12px;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border: 2px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    transition: all 0.3s ease;
  }
}

.buyer-meta {
  min-width: 0;
  flex: 1;
}

.buyer-name-sm {
  font-size: 14px;
  font-weight: 600;
  color: #e4e4e7;
  line-height: 1.3;
}

.order-badges {
  flex-shrink: 0;
}

.card-type-badge {
  display: inline-flex;
  align-items: center;
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;

  &.monthly {
    background: rgba(59, 130, 246, 0.12);
    color: #60a5fa;
  }

  &.yearly {
    background: rgba(168, 85, 247, 0.12);
    color: #c084fc;
  }
}

.order-card-body {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.tier-name {
  font-size: 14px;
  line-height: 1.5;
  color: #a1a1aa;
  min-height: 42px;
}

.order-card-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 14px;
}

.order-amount {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.amount-label {
  font-size: 11px;
  color: #52525b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.amount-value {
  display: flex;
  align-items: baseline;
  color: #4cffa9;

  .currency {
    font-size: 14px;
    margin-right: 2px;
  }

  .number {
    font-size: 22px;
    font-weight: 700;
    font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
    letter-spacing: -0.02em;
  }
}

.order-status-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;

  &.status-pending {
    background: #facc15;
    box-shadow: 0 0 8px rgba(250, 204, 21, 0.4);
  }

  &.status-paid {
    background: #34d399;
    box-shadow: 0 0 8px rgba(52, 211, 153, 0.4);
  }

  &.status-refunded {
    background: #f87171;
    box-shadow: 0 0 8px rgba(248, 113, 113, 0.4);
  }

  &.status-cancelled {
    background: #71717a;
  }
}

.status-text {
  font-size: 12px;
  color: #71717a;
}

.order-card-action {
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}

.view-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #52525b;
  font-weight: 500;
  transition: color 0.2s ease;

  i {
    font-size: 12px;
    transition: transform 0.2s ease;
  }
}

/* ===== 空状态 ===== */
.order-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.02) 0%, rgba(16, 185, 129, 0.02) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  text-align: center;

  h4 {
    font-size: 20px;
    font-weight: 600;
    color: #a1a1aa;
    margin-bottom: 10px;
  }

  p {
    font-size: 14px;
    color: #71717a;
    max-width: 320px;
    line-height: 1.6;
    margin-bottom: 28px;
  }
}

.empty-visual {
  position: relative;
  width: 140px;
  height: 140px;
  margin-bottom: 32px;
}

.empty-ring-outer,
.empty-ring-middle,
.empty-ring-inner {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
}

.empty-ring-outer {
  width: 140px;
  height: 140px;
  border: 2px dashed rgba(16, 185, 129, 0.15);
  animation: rotateRing 20s linear infinite;
}

.empty-ring-middle {
  width: 110px;
  height: 110px;
  border: 1px solid rgba(16, 185, 129, 0.2);
  animation: pulseScale 3s ease-in-out infinite;
}

.empty-ring-inner {
  width: 80px;
  height: 80px;
  border: 2px solid rgba(16, 185, 129, 0.25);
  animation: pulseScale 3s ease-in-out infinite 0.5s;
}

@keyframes rotateRing {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

@keyframes pulseScale {
  0%,
  100% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 0.6;
  }
  50% {
    transform: translate(-50%, -50%) scale(1.08);
    opacity: 1;
  }
}

.empty-icon-box {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 70px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.05));
  border-radius: 50%;
  animation: floatIcon 4s ease-in-out infinite;

  i {
    font-size: 32px;
    color: #34d399;
    opacity: 0.9;
  }
}

@keyframes floatIcon {
  0%,
  100% {
    transform: translate(-50%, -50%) translateY(0);
  }
  50% {
    transform: translate(-50%, -50%) translateY(-6px);
  }
}

/* ===== 订单详情 Modal ===== */
.modal-dialog-top-right {
  min-height: calc(100% - 24px);
  align-items: center;
  display: flex;
  margin-left: auto;
  margin-right: 12px;
  margin-bottom: 12px;
  margin-top: 12px;
}

.order-detail-modal {
  .modal-dialog {
    width: 360px;
  }

  .modal-body {
    padding: 0;
  }

  .modal-content {
    min-height: 100%;
    color: #dbdee1;
    background-color: #1a1a1a;
    min-width: 220px;
    box-shadow: 0 0 10px #6d757a;
  }

  .btn-close {
    color: #fff;
    background-color: #343434;
    border: none;
    border-radius: 50%;
    width: 32px;
    height: 32px;
    padding: 0;
    outline: none;
    box-shadow: none;
    --bs-btn-close-bg: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20fill%3D%22%23fff%22%20class%3D%22bi%20bi-x-circle%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20d%3D%22M8%2015A7%207%200%201%201%208%201a7%207%200%200%201%200%2014m0%201A8%208%200%201%200%208%200a8%208%200%200%200%200%2016%22%2F%3E%3Cpath%20d%3D%22M4.646%204.646a.5.5%200%200%201%20.708%200L8%207.293l2.646-2.647a.5.5%200%200%201%20.708.708L8.707%208l2.647%202.646a.5.5%200%200%201-.708.708L8%208.707l-2.646%202.647a.5.5%200%200%201-.708-.708L7.293%208%204.646%205.354a.5.5%200%200%201%200-.708%22%2F%3E%3C%2Fsvg%3E");
  }
}

.buyer-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.buyer-avatar {
  width: 100px;
  height: 100px;
  background-color: #141414;
  position: relative;
  border-radius: 50%;
  overflow: hidden;
  border: 3px solid rgba(16, 185, 129, 0.3);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.buyer-name {
  font-weight: 600;
  font-size: 16px;
  color: #e4e4e7;
}

.buyer-contact-info {
  display: flex;
  gap: 8px;
  flex-direction: row;
  margin-top: 12px;
}

.btn-cta-primary {
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  outline: 0;
  justify-content: center;
  align-items: center;
  min-height: 38px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  display: flex;
  background: rgba(255, 255, 255, 0.05);
  transition: all 0.2s ease;

  &:hover {
    background: rgba(16, 185, 129, 0.15);
    border-color: rgba(16, 185, 129, 0.3);
    color: #34d399;
  }
}

.product-info {
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.product-info__desc{
  word-break: break-word;
  white-space: pre-wrap;
  font-size: 13px;
  line-height: 1.75;
}
.product-thumbnail {
  aspect-ratio: 4 / 3;
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 12px;
  background: #242424;
  border: 1px solid rgba(255, 255, 255, 0.06);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;

    &.is-broken {
      display: none;
    }
  }

  .thumbnail-placeholder {
    display: none; 
    position: absolute;
    inset: 0;
    align-items: center;
    justify-content: center;
    color: #52525b;

    i {
      font-size: 36px;
    }
  }

  .thumbnail-placeholder:first-child,
  img.is-broken + .thumbnail-placeholder {
    display: flex;
  }
}


.product-core {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.price-wrapper {
  color: #4cffa9;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-weight: 700;

  .price-unit {
    font-size: 16px;
    margin-right: 2px;
  }

  .price-value {
    font-size: 26px;
  }
}

.small-info {
  color: #71717a;
  font-size: 10px;
}

.modal-release-reminder {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  border-radius: 4px;
  width: fit-content;
  padding: 4px 8px;
  font-size: 10px;
  font-weight: 500;
}

/* ===== 响应式设计 ===== */
@media (max-width: 767.98px) {
  .order-section-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .search-toolbar {
    width: 100%;
  }

  .tb-search-group {
    min-width: 100%;
  }

  .order-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .order-card {
    padding: 16px;
    border-radius: 14px;
  }

  .buyer-avatar-sm {
    width: 38px;
    height: 38px;
    border-radius: 10px;

    img {
      border-radius: 10px;
    }
  }

  .buyer-name-sm {
    font-size: 13px;
  }

  .tier-name {
    font-size: 13px;
    min-height: auto;
  }

  .amount-value .number {
    font-size: 20px;
  }

  .order-empty-state {
    padding: 60px 24px;
    border-radius: 14px;
  }

  .empty-visual {
    width: 110px;
    height: 110px;
    margin-bottom: 24px;
  }

  .empty-ring-outer {
    width: 110px;
    height: 110px;
  }

  .empty-ring-middle {
    width: 85px;
    height: 85px;
  }

  .empty-ring-inner {
    width: 60px;
    height: 60px;
  }

  .empty-icon-box {
    width: 55px;
    height: 55px;

    i {
      font-size: 26px;
    }
  }

  .order-empty-state h4 {
    font-size: 18px;
  }

  .order-empty-state p {
    font-size: 13px;
    margin-bottom: 24px;
  }

  .mobile-full-screen-modal {
    min-height: 100%;
    margin: 0;
    width: 100%;
    max-width: 100%;

    .modal-content {
      height: 100%;
    }
  }

  .order-detail-modal .modal-dialog {
    width: 100%;
  }

  .buyer-avatar {
    width: 80px;
    height: 80px;
  }
}

@media (min-width: 48rem) and (max-width: 64rem) {
  .order-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
