<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Modal } from 'bootstrap';
import { equityApi } from '../api/equity.api';
import { useOasisStore } from '../stores/oasis.store';
import { useAlert } from '../../shared/composables/useAlert';
import { renderDateInChina } from '../../shared/utils/common.util';
import { vThrottleClick } from '../../shared/directives/throttleClick';
import { oasisApi } from '../../shared/api/oasis.api';
import { useDelayedLoading } from '../../shared/composables/useDelayedLoading';



import type {
  EquityPeriodInfo,
  EquitySponsorOrder
} from '../types/equity.types';

const route = useRoute();
const oasisStore = useOasisStore();
const { showAlert } = useAlert();



// 滑块常量与快捷选项
const SLIDER_MIN = 1;
const SLIDER_MAX = 1000;
const QUICK_SHARES = [10, 50, 100, 1000] as const;

// 页面核心状态
const submitting = ref(false);
const redemptionLoading = ref(false);
const equity = ref<EquityPeriodInfo | null>(null);
const brandDrawable = ref('0.00');
const oasisDrawable = ref('0.00');
const confirmCountdown = ref(0);

// 赞助配置表单
const sponsorship = reactive({
  shares: 1,
  agreement: false
});

// 兑现列表与二次确认状态
const sponsorOrders = ref<EquitySponsorOrder[]>([]);
const sponsorOrderCount = ref(0);
const confirmingId = ref<string | null>(null);
const redeemingOrderId = ref<string | null>(null);
let confirmTimer: number | null = null;

// Bootstrap Modal 原生实例
const focusModalEl = ref<HTMLElement | null>(null);
const redemptionModalEl = ref<HTMLElement | null>(null);
let focusModal: Modal | null = null;
let redemptionModal: Modal | null = null;


const {
  showSkeleton: showPageSkeleton,
  isFinished: initFinish,
  startLoading: startPageLoading,
  finishLoading: finishPageLoading
} = useDelayedLoading({ delay: 150, minDuration: 300 });

const activeHandle = computed(
  () => oasisStore.announce?.handle || String(route.params.oasisHandle ?? '')
);

const totalRedeemableAmount = computed(() =>
  sponsorOrders.value.reduce((sum, item) => sum + Number(item.donationAmount) * 0.13, 0).toFixed(2)
);

// 滑块动态渐变轨道背景
const sliderBackground = computed(() => {
  const percentage = ((sponsorship.shares - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100;
  return {
    background: `linear-gradient(to right, #3b82f6 ${percentage}%, #121212 ${percentage}%)`
  };
});

// 需支付总额（保留两位小数展示）
const costTotal = computed(() => {
  if (!equity.value) return '0.00';
  return (sponsorship.shares * Number(equity.value.price)).toFixed(2);
});

// 当期是否仍有剩余可赞助额度
const hasCredit = computed(() => {
  if (!equity.value) return false;
  return Number(equity.value.sold) < Number(equity.value.shares);
});

// 计算赞助进度百分比
const soldProgress = computed(() => {
  if (!equity.value) return 0;
  const totalShares = Number(equity.value.shares);
  if (totalShares <= 0) return 0;
  const ratio = (100 * Number(equity.value.sold)) / totalShares;
  return Number(Math.min(100, ratio).toFixed(2));
});

function setShares(toShares: number): void {
  sponsorship.shares = toShares;
}

function calcOrderRedemption(donationAmount: string): string {
  return (Number(donationAmount) * 0.13).toFixed(2);
}

function clearConfirmTimer(): void {
  if (confirmTimer !== null) {
    window.clearInterval(confirmTimer);
    confirmTimer = null;
  }
  confirmCountdown.value = 0;
}


async function retrieveEquityInfo(): Promise<void> {
  if (!oasisStore.oasisId) return;
  try {
    const res = await equityApi.fetchLatestEquityInfo(oasisStore.oasisId);
    if (res.data.code === 200) {
      equity.value = res.data.info ?? null;
    }
  } finally {
   await finishPageLoading();
  }
}

async function retrieveOasisFinInfo(): Promise<void> {
  if (!oasisStore.oasisId) return;
  const res = await oasisApi.retrieveOasisFinInfo(oasisStore.oasisId);
  if (res.data.code === 200 && res.data.billboard) {
    oasisDrawable.value = String(res.data.billboard.drawable ?? '0.00');
  }
}

async function retrieveBrandFinInfo(): Promise<void> {
  const res = await oasisApi.retrieveBrandFinInfo();
  if (res.data.code === 200 && res.data.billboard) {
    brandDrawable.value = String(res.data.billboard.drawable ?? '0.00');
  }
}

async function loadPage(): Promise<void> {
  if (!oasisStore.oasisId) return;
  await Promise.all([
    retrieveEquityInfo(),
    retrieveOasisFinInfo(),
    retrieveBrandFinInfo()
  ]);
}


function openBuyFocusModal(): void {
  if (!sponsorship.agreement || !hasCredit.value || !equity.value) return;
  focusModal?.show();
}

function closeBuyFocusModal(): void {
  if (submitting.value) return;
  focusModal?.hide();
}

async function submitBuyEquity(): Promise<void> {
  if (!equity.value?.periodId || submitting.value) return;
  submitting.value = true;
  try {
    const res = await equityApi.buyEquity({
      periodId: equity.value.periodId,
      shares: sponsorship.shares,
      agreement: sponsorship.agreement
    });
    const { code, message } = res.data;

    if (code === 200) {
      await loadPage();
      sponsorship.shares = 1;
      sponsorship.agreement = false;
      submitting.value = false;
      closeBuyFocusModal();
      showAlert('赞助成功，感谢您对部落的支持，祝愉快！');
      return;
    }

    if (code === 40007) {
      showAlert('您的账户余额不足，处理失败');
    } else if (code === 40024) {
      showAlert('您是管理员，管理员购买权益功能暂未开放');
    } else if (code === 40038) {
      showAlert('【权益赞助】功能仅对已加入的成员开放');
    } else {
      showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${message ?? ''}`);
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${errMsg}`);
  } finally {
    submitting.value = false;
  }
}



async function openRedemptionModal(): Promise<void> {
  if (!oasisStore.oasisId) return;
  confirmingId.value = null;
  clearConfirmTimer();
  redemptionLoading.value = true;
  redemptionModal?.show();

  try {
    const res = await equityApi.fetchSponsorEquityOrders({
      oasisId: oasisStore.oasisId,
      current: 1,
      size: 20
    });
    if (res.data.code === 200) {
      sponsorOrders.value = res.data.order.records ?? [];
      sponsorOrderCount.value = Number(res.data.order.total ?? 0);
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    showAlert(`获取持有权益列表失败：${errMsg}`);
  } finally {
    redemptionLoading.value = false;
  }
}


async function writeOffOneOrder(orderId: string): Promise<void> {
  if (redeemingOrderId.value) return;
  redeemingOrderId.value = orderId;
  try {
    const res = await equityApi.writeOffEquityOrder(orderId);
    const { code, message } = res.data;

    if (code === 200) {
      sponsorOrders.value = sponsorOrders.value.filter(
        (order) => order.orderId !== orderId
      );
      sponsorOrderCount.value = Math.max(0, sponsorOrderCount.value - 1);
      await loadPage();
      showAlert('兑现成功！相关款项已转入');
      return;
    }

    if (code === 40007) {
      showAlert('部落余额不足，处理失败');
    } else {
      showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${message ?? ''}`);
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${errMsg}`);
  } finally {
    redeemingOrderId.value = null;
  }
}

function handleOrderWriteOffClick(order: EquitySponsorOrder): void {
  if (redeemingOrderId.value === order.orderId) return;

  if (confirmingId.value !== order.orderId) {
    clearConfirmTimer();
    confirmingId.value = order.orderId;
    confirmCountdown.value = 10;

    confirmTimer = window.setInterval(() => {
      if (confirmCountdown.value > 1) {
        confirmCountdown.value -= 1;
      } else {
        confirmingId.value = null;
        clearConfirmTimer();
      }
    }, 1000);
  } else {
    confirmingId.value = null;
    clearConfirmTimer();
    writeOffOneOrder(order.orderId);
  }
}

onMounted(() => {
  if (focusModalEl.value) {
    focusModal = new Modal(focusModalEl.value);
  }
  if (redemptionModalEl.value) {
    redemptionModal = new Modal(redemptionModalEl.value);
    redemptionModalEl.value.addEventListener('hidden.bs.modal', () => {
      confirmingId.value = null;
      clearConfirmTimer();
    });
  }
});

watch(
  () => oasisStore.oasisId,
  (newId) => {
    if (newId) {
      startPageLoading();
      loadPage();
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  clearConfirmTimer();
  focusModal?.dispose();
  redemptionModal?.dispose();
});
</script>

<template>
  <div class="content-wrapper w-100">

    <Transition name="fade" mode="out-in">

      <!-- 仅当超过 150ms 仍未完成时，才显示骨架屏 -->
      <div v-if="showPageSkeleton" key="skeleton" class="equity-container">
        <div class="card">
          <div class="card-content pt-4">
            <div class="skeleton-line w-25 h-14 shimmer mb-3"></div>
            <div class="skeleton-line w-50 h-40 shimmer mb-3"></div>
            <div class="skeleton-btn shimmer mb-4"></div>
            <div class="pt-3 border-top border-secondary border-opacity-25 d-flex justify-content-between">
              <div class="skeleton-line w-25 h-16 shimmer"></div>
              <div class="skeleton-line w-25 h-20 shimmer"></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-content">
            <div class="skeleton-line w-25 h-20 shimmer mb-4"></div>
            <div class="skeleton-line w-100 h-12 shimmer mb-4"></div>
            <div v-for="i in 3" :key="i" class="d-flex justify-content-between align-items-center py-3">
              <div class="skeleton-line w-25 h-16 shimmer"></div>
              <div class="skeleton-line w-25 h-24 shimmer"></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-content">
            <div class="skeleton-line w-25 h-20 shimmer mb-3"></div>
            <div class="skeleton-box h-120 shimmer mb-4"></div>
            <div class="skeleton-line w-100 h-12 shimmer mb-4"></div>
            <div class="quick-buttons">
              <div v-for="i in 4" :key="i" class="skeleton-box h-42 shimmer"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 150ms 内未完成且未到时间时，这里保持空白不渲染任何状态，避免空状态误闪 -->
      <div v-else-if="!initFinish" key="pending"></div>

      <!-- 加载完成且无数据：空状态 -->
      <div v-else-if="!equity" key="empty" class="content-blank">
        <div class="not-found-resource">
          <img src="https://d13-content.oss-cn-hangzhou.aliyuncs.com/common/image/not-found-result.png" alt="bluvarri-service-not-found"/>
          <h4>内容筹备中，敬请期待</h4>
          <a v-if="oasisStore.isInitiator"  :href="`/${activeHandle}/setting-equity-register`">
            <button class="btn-config-now">配置权益</button>
          </a>
        </div>
      </div>

      <!-- 加载完成且有数据：真实页面 -->
      <div v-else key="content" class="equity-container">
        <div class="card asset-card">
          <div class="status-badge">第 {{ equity.period }} 期发行中</div>
          <div class="card-content">
            <div class="asset-section">
              <div class="section-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <path d="M2 10h20" />
                </svg>
                <span>已持有权益</span>
              </div>
              <div class="balance-amount">
                {{ equity.holdingEquityValue ? equity.holdingEquityValue : '0.00' }}
              </div>
              <button v-throttle-click="openRedemptionModal" type="button" class="recharge-btn">
                <span>兑现</span>
                <span>→</span>
              </button>
            </div>
            <div class="equity-section">
              <div class="section-label">
                <span>账户余额</span>
              </div>
              <div class="equity-value">¥{{ brandDrawable }}</div>
            </div>
          </div>
        </div>

        <div class="card details-card">
          <div class="card-content">
            <h2 class="card-title">权益详情</h2>

            <div class="progress-section">
              <div class="progress-header">
                <span class="progress-label">援助进度</span>
                <span class="progress-value">{{ soldProgress }}%</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill" :style="{ width: `${soldProgress}%` }"></div>
              </div>
              <p class="progress-hint">成为赞助人，支持你喜爱的艺术家、创作者与梦想家，让每份热爱都有回响</p>
            </div>

            <div class="detail-card">
              <div class="detail-row">
                <div class="detail-left">
                  <svg xmlns="http://w3.org" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
                    <path d="m15 9-6 6" /><path d="M9 9h.01" /><path d="M15 15h.01" />
                  </svg>
                  <span class="detail-left-text">权益单价</span>
                </div>
                <div class="detail-right">
                  <div class="detail-value">¥{{ equity.price }}</div>
                  <div class="detail-subtext">每份</div>
                </div>
              </div>
            </div>

            <div class="detail-card">
              <div class="detail-row">
                <div class="detail-left">
                  <svg xmlns="http://w3.org" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M16 7h6v6" /><path d="m22 7-8.5 8.5-5-5L2 17" />
                  </svg>
                  <span class="detail-left-text">回馈倍数</span>
                </div>
                <div class="detail-right">
                  <div class="detail-value">最高{{ equity.earningYield }}X</div>
                  <div class="detail-subtext">兑换倍率为0.13X</div>
                </div>
              </div>
            </div>

            <div class="detail-card">
              <div class="detail-row">
                <div class="detail-left">
                  <svg xmlns="http://w3.org" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" />
                    <path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" />
                    <path d="m2 16 6 6" /><circle cx="16" cy="9" r="2.9" /><circle cx="6" cy="5" r="3" />
                  </svg>
                  <span class="detail-left-text">部落余额</span>
                </div>
                <div class="detail-right">
                  <div class="detail-value">￥{{ oasisDrawable }}</div>
                  <div class="detail-subtext">部落发展与运营积累的资金池</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card purchase-card">
          <div class="card-content">
            <div class="section-label" style="margin-bottom: 20px">
              <h2 class="card-title" style="margin-bottom: 0">配置份数</h2>
            </div>

            <div class="purchase-preview">
              <div class="preview-label">当前份数</div>
              <div style="display: flex; align-items: baseline; justify-content: center; gap: 12px">
                <div class="preview-amount">{{ sponsorship.shares }}</div>
                <span class="preview-unit">份</span>
              </div>
              <div class="preview-hint">拖动滑块或点击快捷按钮调整</div>
            </div>

            <div class="slider-container">
              <input v-model.number="sponsorship.shares"
                :style="sliderBackground"
                :min="SLIDER_MIN"
                :max="SLIDER_MAX"
                type="range" step="1" class="slider" />
              <div class="slider-marks">
                <span>{{ SLIDER_MIN }} 份</span>
                <span>{{ SLIDER_MAX }} 份</span>
              </div>
            </div>

            <div class="quick-buttons">
              <button v-for="num in QUICK_SHARES" :key="num" type="button" class="quick-btn"
                :class="{ active: sponsorship.shares === num }"
                @click="setShares(num)">
                {{ num }}
              </button>
            </div>

            <div class="cost-card">
              <div class="cost-label">需支付金额</div>
              <div class="cost-amount">¥{{ costTotal }}</div>
              <div class="cost-detail">{{ sponsorship.shares }} 份 × ¥{{ equity.price }}/份</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-content">
            <label class="checkbox-container">
              <input v-model="sponsorship.agreement" type="checkbox" class="checkbox" />
              <div class="checkbox-label">
                我知晓已赞助的权益是对相关社区的无偿支持与打赏，如部落运营者以回报或收益保证邀您赞助，请您举报或者即刻离开，以免受骗遭受财产损失，未成年的小朋友请在家长的授权下进行赞助；另外，你可通过兑换功能折现已持有的权益，为感谢您对社区的支持，部落运营方可能会通过权益回馈的方式回收你持有的权益。
              </div>
            </label>
            <button v-throttle-click="openBuyFocusModal"  :disabled="!sponsorship.agreement || !hasCredit" type="button" class="purchase-btn" style="margin-top: 16px">
              <div class="btn-content">
                <span v-if="!hasCredit">本期赞助已满额</span>
                <span v-else>赞助</span>
              </div>
            </button>
          </div>
        </div>

        <div style="width: 100%; height: 50px"></div>
      </div>

    </Transition>
  </div>

  <div class="modal-container">
    <div ref="focusModalEl" class="modal fade focus-modal" data-bs-backdrop="static" data-bs-keyboard="false" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
  
          <div class="modal-body p-4">
            <div class="d-flex flex-column text-center">
              <div class="alert-icon-ring mx-auto mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-donut preview-icon"><path d="M20.5 10a2.5 2.5 0 0 1-2.4-3H18a2.95 2.95 0 0 1-2.6-4.4 10 10 0 1 0 6.3 7.1c-.3.2-.8.3-1.2.3"/><circle cx="12" cy="12" r="3"/></svg>
              </div>

              <h5 class="fw-bold modal-head mb-1">确认赞助信息</h5>
              <p class="modal-subtext mb-3">感谢您对部落提供无偿的援助，支付前请核对以下信息</p>

              <div class="order-summary-card text-start mb-4">
                <div class="summary-row">
                  <span class="summary-label">权益期数</span>
                  <span class="summary-value">第 {{ equity?.period }} 期</span>
                </div>
                <div class="summary-row">
                  <span class="summary-label">份数</span>
                  <span class="summary-value">{{ sponsorship.shares }} 份</span>
                </div>
                <div class="summary-row">
                  <span class="summary-label">售价</span>
                  <span class="summary-value">¥{{ equity?.price }}/份</span>
                </div>
                <div class="summary-divider"></div>
                <div class="summary-row align-items-baseline">
                  <span class="summary-label">支付总额</span>
                  <span class="cost-highlight">¥{{ costTotal }}</span>
                </div>
              </div>

              <!-- 底部操作按钮 -->
              <div class="d-flex gap-3">
                <button @click="closeBuyFocusModal" :disabled="submitting" type="button" class="btn btn-cancel">
                  取消操作
                </button>
                <button v-throttle-click="submitBuyEquity" :disabled="submitting" type="button" class="btn btn-confirm">
                  <span v-if="submitting" class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  {{ submitting ? '处理中...' : '确认赞助' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>


  <div ref="redemptionModalEl" class="modal fade redemption-modal" tabindex="-1" style="background: rgba(0, 0, 0, 0.5);">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg mobile-full-screen-modal">
      <div class="modal-content">
        <div class="modal-header">
          <div class="d-flex align-items-center gap-3">
            <div class="header-icon text-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-egg-fried preview-icon"><circle cx="11.5" cy="12.5" r="3.5"/><path d="M3 8c0-3.5 2.5-6 6.5-6 5 0 4.83 3 7.5 5s5 2 5 6c0 4.5-2.5 6.5-7 6.5-2.5 0-2.5 2.5-6 2.5s-7-2-7-5.5c0-3 1.5-3 1.5-5C3.5 10 3 9 3 8"/></svg>
            </div>
            <div>
              <h5 class="modal-title fw-bold mb-1">权益兑现</h5>
              <p class="text-secondary mb-0 small">按 0.13 倍折现你持有的权益</p>
            </div>
          </div>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body">

          <!-- skeleton -->
          <div v-if="redemptionLoading" class="write-off-box">
            <div class="d-flex align-items-center justify-content-between mb-3">
              <div class="d-flex align-items-center gap-2">
                <div class="skeleton-line shimmer" style="width: 68px; height: 20px"></div>
                <div class="skeleton-line shimmer" style="width: 42px; height: 20px"></div>
              </div>
              <div class="skeleton-line shimmer" style="width: 110px; height: 18px"></div>
            </div>

            <div class="d-flex flex-column gap-3">
              <div v-for="i in 2" :key="i" class="order-card">
                <div class="d-flex justify-content-between align-items-start mb-4">
                  <div>
                    <div class="skeleton-line shimmer mb-2" style="width: 64px; height: 24px"></div>
                    <div class="skeleton-line shimmer" style="width: 132px; height: 16px"></div>
                  </div>
                  <div class="d-flex flex-column align-items-end">
                    <div class="skeleton-line shimmer mb-2" style="width: 48px; height: 14px"></div>
                    <div class="skeleton-line shimmer" style="width: 76px; height: 22px"></div>
                  </div>
                </div>

                <div class="order-details mb-3">
                  <div class="row g-0">
                    <div v-for="col in 3" :key="col" class="col-4 order-detail-item py-1">
                      <div class="skeleton-line shimmer mx-auto mb-2" style="width: 48px; height: 13px"></div>
                      <div class="skeleton-line shimmer mx-auto" style="width: 60px; height: 18px"></div>
                    </div>
                  </div>
                </div>

                <div class="skeleton-btn shimmer" style="height: 52px; border-radius: 0.75rem"></div>
              </div>
            </div>
          </div>

          <!-- core content -->
          <div v-else-if="sponsorOrders.length > 0" class="write-off-box">

            <div class="mb-4">
              <div class="d-flex align-items-center justify-content-between mb-3">
                <div class="d-flex align-items-center gap-2">
                  <h6 class="fw-bold mb-0 text-light">持有权益</h6>
                  <span class="count-badge">{{ sponsorOrderCount }} 笔</span>
                </div>
                <div class="small text-secondary">
                  全部权益可兑现 <span class="text-info fw-bold">¥{{ totalRedeemableAmount }}</span>
                </div>
              </div>

              <div class="d-flex flex-column gap-3">
                
                <div v-for="order in sponsorOrders" :key="order.orderId" class="order-card">
                  <div class="d-flex justify-content-between align-items-start mb-4">
                    <div class="d-flex gap-3">
                      <div>
                        <div class="d-flex align-items-center gap-2 mb-1">
                          <span class="period-badge">第 {{order.period}} 期</span>
                        </div>
                        <div class="d-flex align-items-center gap-1 text-secondary small">
                          <i class="bi bi-calendar3"></i>
                          <span>{{renderDateInChina(order.createAt)}}</span>
                        </div>
                      </div>
                    </div>
                    <div class="text-end">
                      <small class="text-secondary d-block mb-1 fw-medium" style="line-height: 28px;">回馈金额</small>
                      <div class="d-flex align-items-baseline justify-content-end gap-1">
                        <small class="text-success">¥</small>
                        <h4 style="font-size: 16px; " class="text-success fw-bold mb-0">{{order.redemptionAmount}}</h4>
                      </div>
                    </div>
                  </div>

                  <div class="order-details mb-3">
                    <div class="row g-0">
                      <div class="col-4 order-detail-item">
                        <small class="text-secondary d-block mb-1 fw-medium">赞助金额</small>
                        <div class="fw-bold detail-item__value">¥{{order.donationAmount}}</div>
                      </div>
                      <div class="col-4 order-detail-item">
                        <small class="text-secondary d-block mb-1 fw-medium">份数</small>
                        <div class="fw-bold detail-item__value">{{order.shares}} 份</div>
                      </div>
                      <div class="col-4 order-detail-item">
                        <small class="text-secondary d-block mb-1 fw-medium">倍数</small>
                        <div class="fw-bold detail-item__value">{{order.earningYield}}x</div>
                      </div>
                    </div>
                  </div>

                  <button v-throttle-click="() => handleOrderWriteOffClick(order)" type="button" class="redeem-btn"
                    :class="{ 'button-confirm': confirmingId === order.orderId }"
                    :disabled="redeemingOrderId === order.orderId">
                    <span v-if="redeemingOrderId === order.orderId">处理中...</span>
                    <template v-else-if="confirmingId !== order.orderId">
                      <span>立即兑现</span>
                      <span class="fw-bolder ms-2">¥{{ calcOrderRedemption(order.donationAmount) }}</span>
                    </template>
                    <span v-else class="fw-bold">再次点击确认兑现，{{ confirmCountdown }} 秒后自动关闭</span>
                  </button>

                </div>

            
              </div>
            </div>

          </div>

          <!-- loaded and not content -->
          <div v-else class="empty-body-content">
            <div class="text-center">
              <div class="mb-3">
                <i class="bi bi-inbox text-secondary" style="font-size: 3rem; opacity: 0.5;"></i>
              </div>
              <h6 class="text-secondary fw-normal">暂无可兑现的权益</h6>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  </div>


</template>
<style scoped lang="scss">

@keyframes skeleton-shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.shimmer {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.06) 25%,
    rgba(255, 255, 255, 0.14) 50%,
    rgba(255, 255, 255, 0.06) 75%
  );
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.5s infinite linear;
}

.skeleton-line {
  border-radius: 6px;
  flex-shrink: 0;
}

.skeleton-box {
  width: 100%;
  border-radius: 12px;
}

.skeleton-btn {
  width: 100%;
  height: 44px;
  border-radius: 12px;
}

.h-12 { height: 12px; }
.h-14 { height: 14px; }
.h-16 { height: 16px; }
.h-20 { height: 20px; }
.h-24 { height: 24px; }
.h-40 { height: 40px; }
.h-42 { height: 42px; }
.h-120 { height: 120px; }


.equity-container {
  max-width: 672px;
  margin: 0 auto;
  padding: 48px 16px 24px;
}

.card {
  position: relative;
  overflow: hidden;
  background: linear-gradient(15deg, #212121, #141414);
  border: 2px solid #232428;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  margin-bottom: 24px;
}

.status-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 12px;
  background: rgba(245, 158, 11, 0.2);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
  color: #fbbf24;
  font-size: 13px;
  font-weight: 600;
  backdrop-filter: blur(8px);
  z-index: 10;
}

.card-content {
  padding: 20px 24px;
  position: relative;
  z-index: 10;
}

.asset-section {
  padding-top: 32px;
}

.section-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #c4c9ce;
  font-size: 14px;
  margin-bottom: 8px;
}

.balance-amount {
  font-size: 40px;
  font-weight: 800;
  background: linear-gradient(135deg, #f8fafc, #cbd5e1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 16px;
  line-height: 1.1;
}

.recharge-btn {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.recharge-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
}

.equity-section {
  padding-top: 16px;
  border-top: 1px solid rgba(51, 65, 85, 0.5);
  margin-top: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.equity-value {
  font-size: 20px;
  font-weight: 700;
  color: #10b981;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #f8fafc;
  margin-bottom: 16px;
}

.progress-section {
  margin-bottom: 24px;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.progress-label {
  font-size: 14px;
  color: #c4c9ce;
}

.progress-value {
  font-size: 14px;
  font-weight: 600;
  color: #f97316;
}

.progress-bar {
  height: 12px;
  background: #333;
  border-radius: 999px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #fb923c, #fbbf24);
  box-shadow: 0 0 12px rgba(251, 146, 60, 0.5);
  border-radius: 999px;
  transition: width 0.5s ease;
}

.progress-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #c4c9ce;
}

.detail-card {
  padding: 16px 0px;
  border-radius: 12px;
  margin-bottom: 12px;
  backdrop-filter: blur(4px);
}

.detail-card:last-child {
  margin-bottom: 0;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detail-left {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fb923c;
}

.detail-left svg {
  width: 20px;
  height: 20px;
}

.detail-left-text {
  font-size: 14px;
  font-weight: 500;
}

.detail-right {
  text-align: right;
}

.detail-value {
  font-size: 24px;
  font-weight: 700;
  color: #f8fafc;
  line-height: 1.2;
}

.detail-subtext {
  font-size: 12px;
  color: #c4c9ce;
  margin-top: 2px;
}

.purchase-card {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.05), transparent 50%, rgba(99, 102, 241, 0.05));
}

.purchase-preview {
  text-align: center;
  padding: 32px;
  background: linear-gradient(15deg, #2e2e2e, #141414);
  border-color: #232428;
  border-radius: 16px;
  margin-bottom: 24px;
}

.preview-label {
  font-size: 12px;
  font-weight: 500;
  color: #c4c9ce;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.preview-amount {
  font-size: 64px;
  font-weight: 900;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1;
  margin-bottom: 12px;
  position: relative;
}

.preview-amount::before {
  content: '';
  position: absolute;
  inset: -10px;
  background: radial-gradient(circle, rgba(59, 130, 246, 0.2), transparent 70%);
  filter: blur(20px);
  z-index: -1;
}

.preview-unit {
  font-size: 24px;
  font-weight: 700;
  color: #60a5fa;
}

.preview-hint {
  font-size: 14px;
  color: #c4c9ce;
  margin-top: 16px;
}

.slider-container {
  margin: 24px 0;
  position: relative;
}

.slider {
  width: 100%;
  height: 8px;
  -webkit-appearance: none;
  appearance: none;
  background: #0f172a;
  border-radius: 999px;
  outline: none;
  cursor: pointer;
  position: relative;
}

.slider:before {
  content: none;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 24px;
  height: 24px;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2), 0 4px 12px rgba(59, 130, 246, 0.4);
}

.slider::-moz-range-thumb {
  width: 24px;
  height: 24px;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  border-radius: 50%;
  border: none;
  cursor: pointer;
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2), 0 4px 12px rgba(59, 130, 246, 0.4);
}

.slider-marks {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 12px;
  color: #c4c9ce;
}

.quick-buttons {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin: 24px 0;
}

.quick-btn {
  padding: 12px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  background: #121212;
  border: 1px solid #232428;
  color: #cbd5e1;
  cursor: pointer;
  transition: all 0.3s;
}

.quick-btn:hover {
  background: rgba(51, 65, 85, 0.5);
}

.quick-btn.active {
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  color: white;
  border-color: transparent;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

.cost-card {
  background: linear-gradient(135deg, #2e2e2e, #141414);
  border-color: #232428;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 12px;
}

.cost-label {
  font-size: 12px;
  font-weight: 500;
  color: #c4c9ce;
  margin-bottom: 8px;
}

.cost-amount {
  font-size: 48px;
  font-weight: 900;
  color: #f8fafc;
  line-height: 1;
  margin-bottom: 8px;
}

.cost-detail {
  font-size: 14px;
  color: #c4c9ce;
}


.checkbox-container {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  background: #2f2f2f45;
  border: 2px solid #232428;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.checkbox-container:hover {
  border-color: #555;
}

.checkbox {
  width: 20px;
  height: 20px;
  margin-top: 2px;
  cursor: pointer;
  accent-color: #3b82f6;
}

.checkbox-label {
  flex: 1;
  font-size: 14px;
  font-weight: 500;
  color: #c4c9ce;
  line-height: 1.5;
}


.purchase-btn {
  width: 100%;
  padding: 20px 24px;
  border-radius: 12px;
  font-size: 20px;
  font-weight: 700;
  border: none;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.purchase-btn:enabled {
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  color: white;
  box-shadow: 0 8px 24px rgba(59, 130, 246, 0.4);
}

.purchase-btn:enabled:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px rgba(59, 130, 246, 0.5);
}

.purchase-btn:enabled:active {
  transform: scale(0.98);
}

.purchase-btn:disabled {
  background: #334155;
  color: #c4c9ce;
  cursor: not-allowed;
  opacity: 0.6;
}

.btn-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.bi-inbox {
  display: inline-block;
  animation: fadeInDown 0.5s ease-out;
}

.focus-modal {
  .modal-content {
    position: relative;
    background: linear-gradient(145deg, #23252a 0%, #141416 100%);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 16px;
    box-shadow: 0 24px 48px rgba(0, 0, 0, 0.65);
    color: #f8fafc;
  }
  .alert-icon-ring {
    width: 60px;
    height: 60px;
    margin-top: 8px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle, rgba(59, 130, 246, 0.25) 0%, rgba(59, 130, 246, 0.06) 70%);
    border: 1px solid rgba(59, 130, 246, 0.35);
    color: #60a5fa;
    font-size: 28px;
  }

  .modal-head {
    color: #f8fafc;
    font-size: 1.15rem;
    letter-spacing: 0.5px;
  }

  .modal-subtext {
    font-size: 13px;
    color: #94a3b8;
  }

  .order-summary-card {
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
  }

  .summary-label {
    color: #94a3b8;
  }

  .summary-value {
    color: #e4e4e7;
    font-weight: 600;
  }

  .summary-divider {
    height: 1px;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.12);
    margin: 2px 0;
  }

  .cost-highlight {
    font-size: 22px;
    font-weight: 800;
    color: #60a5fa;
  }

  .btn-cancel {
    flex: 1;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    color: #cbd5e1;
    font-size: 14px;
    font-weight: 500;
    padding: 11px 16px;
    transition: all 0.15s ease;

    &:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
  }

  .btn-confirm {
    flex: 1.3;
    background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
    border: none;
    border-radius: 10px;
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    padding: 11px 16px;
    transition: all 0.15s ease;

    &:hover:not(:disabled) {
      opacity: 0.94;
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(59, 130, 246, 0.35);
    }

    &:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
  }
}


@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }

  to {
    opacity: 0.5;
    transform: translateY(0);
  }
}

.redemption-modal {

  .modal-title{
    color: #f1f5f9;
  }

  .modal-content {
    background: linear-gradient(135deg, #2f2f2f, #141414);
    border: 2px solid #232428;
    border-radius: 1.5rem;
  }

  .modal-header {
    border-bottom: 1px solid #ffffff0f;
    padding: 1.5rem;
  }

  .modal-body {
    max-height: 70vh;
    overflow-y: auto;
    padding: 1.25rem 1.5rem;
  }

  .modal-body::-webkit-scrollbar {
    width: 8px;
  }

  .modal-body::-webkit-scrollbar-track {
    background: #1e293b;
    border-radius: 4px;
  }

  .modal-body::-webkit-scrollbar-thumb {
    background: #475569;
    border-radius: 4px;
  }

  .modal-body::-webkit-scrollbar-thumb:hover {
    background: #c4c9ce;
  }

  .empty-body-content {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 320px;
  }

  /* 头部图标 */
  .header-icon {
    width: 40px;
    height: 40px;
    background: linear-gradient(135deg, #3b82f6, #6366f1);
    border-radius: 0.75rem;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.3);
  }

  .detail-item__value{
    color: #f1f5f9;
  }

  /* 订单卡片 */
  .order-card {
    background: #00000040;
    border: 1px solid #ffffff0a;
    border-radius: 1rem;
    transition: all 0.3s ease;
    padding: 1rem;
  }

  .order-card:hover {
    border-color: #3b82f6;
    box-shadow: 0 20px 25px -5px rgba(59, 130, 246, 0.2);
  }

  /* 期数徽章 */
  .period-badge {
    background: rgba(249, 115, 22, 0.2);
    color: #fdba74;
    border: 1px solid rgba(249, 115, 22, 0.3);
    padding: 0.25rem 0.625rem;
    border-radius: 0.375rem;
    font-size: 0.75rem;
    font-weight: 600;
  }

  /* 订单详情网格 */
  .order-details {
    background: #000;
    border: 1px solid #ffffff0f;
    border-radius: 0.75rem;
    padding: 0.75rem;
  }

  .order-detail-item {
    text-align: center;
  }

  .order-detail-item:not(:last-child) {
    border-right: 1px solid #334155;
  }

  .redeem-btn {
    background: linear-gradient(90deg, #3b82f6, #4f46e5);
    border: none;
    border-radius: 0.75rem;
    padding: 1rem;
    font-weight: 700;
    font-size: 1rem;
    color: white;
    width: 100%;
    transition: all 0.3s ease;
    position: relative;
    overflow: hidden;
  }

  .redeem-btn:hover {
    background: linear-gradient(90deg, #2563eb, #4338ca);
    transform: translateY(-1px);
  }

  .redeem-btn:active {
    transform: scale(0.98);
  }

  .redeem-btn::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
    transition: left 0.7s;
  }

  .redeem-btn:hover::before {
    left: 100%;
  }

  .redeem-btn:disabled {
    background: #2f2f2f;
    cursor: not-allowed;
    opacity: 0.6;
    box-shadow: none;
  }

  .button-confirm {
    background: linear-gradient(135deg, #f97316, #f59e0b);
    color: #fff;
    animation: confirmPulse 1.5s infinite;
  }

  @keyframes confirmPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
    50% { box-shadow: 0 0 0 6px rgba(245, 158, 11, 0); }
  }

  .button-confirm:hover {
    transform: translateY(-2px);
    background: #f59e0b;
    box-shadow: none;
  }

  .text-secondary {
    color: #c4c9ce;
  }

  .redeemed-card {
    background: rgba(15, 23, 42, 0.2);
    border: 1px solid rgba(51, 65, 85, 0.5);
    border-radius: 0.75rem;
  }

  .redeemed-icon {
    width: 36px;
    height: 36px;
    background: #475569;
    border-radius: 0.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* 空状态 */
  .empty-state {
    text-align: center;
    padding: 4rem 2rem;
  }

  .empty-icon {
    width: 80px;
    height: 80px;
    background: linear-gradient(135deg, #1e293b, #334155);
    border-radius: 1rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 1rem;
    box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.3);
  }



  /* 计数徽章 */
  .count-badge {
    background: rgba(16, 185, 129, 0.2);
    color: #6ee7b7;
    border: 1px solid rgba(16, 185, 129, 0.3);
    padding: 0.125rem 0.5rem;
    border-radius: 0.25rem;
    font-size: 0.75rem;
    font-weight: 600;
  }
}


.content-blank {
  padding-left: 12px;
  padding-right: 12px;
  height: 100%;
}


.not-found-resource {
  padding: 16px;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  background-color: #141414;
  width: 100%;
}

.not-found-resource img {
  height: 145px;
  background-repeat: no-repeat;
  background-size: contain;
}

.not-found-resource p {
  font-size: 16px;
  line-height: 1.25;
  font-weight: 400;
  color: #61666d;
}

.not-found-resource h4 {
  font-size: 15px;
  line-height: 1.25;
  font-weight: 600;
  margin-bottom: 8px;
  color: #b5bac1;
}

.btn-config-now {
  color: #fff;
  box-shadow: none;
  border: none;
  border-radius: 5px;
  outline: none;
  padding: 6px 12px;
  font-size: 13px;
  background-color: #9373ee;
  width: 100%;
}

.btn-config-now:hover {
  background-color: #b19af3;
}
@media (max-width: 768px) {
  .mobile-full-screen-modal {
    min-height: 100%;
    margin: 0;
    width: 100%;
    max-width: 100%;
  }
  .mobile-full-screen-modal .modal-content {
    height: 100%;
  }
  .redemption-modal .modal-content {
    border-radius: 0;
  }

}

@media (max-width: 767px) {
  .equity-container {
    padding: 12px;
    max-width: unset;
  }
  .purchase-btn{
    padding: 12px;
  }

  .balance-amount {
    font-size: 24px;
  }

  .preview-amount {
    font-size: 48px;
  }

  .cost-amount {
    font-size: 32px;
  }

  .profit-value {
    font-size: 28px;
  }

  .btn-amount {
    font-size: 24px;
  }

  .card-content {
    border-radius: 8px;
    padding: 12px;
  }


  .cost-card,
  .checkbox-container {
    padding: 12px;
  }
  .detail-card{
    padding: 8px 0px;
  }

  .detail-subtext,
  .detail-left-text {
    font-size: 10px;
  }

  .detail-left svg {
    width: 16px;
    height: 16px;
  }

  .detail-value {
    font-size: 16px;
  }


  .redemption-modal .order-details {
    padding: 4px;
  }

  .redemption-modal .order-card {
    padding: 12px;
  }

  .redemption-modal {
    .modal-header {
      padding: 1rem;
    }

    .modal-body {
      max-height: unset;
      padding: 1rem;
      padding-bottom: calc(1.5rem + env(safe-area-inset-bottom));
    }

    .detail-item__value {
      font-size: 14px;
    }
  }

}

.content-wrapper {
    height: 100%;
}
@media (max-width: 767px) {
  .content-wrapper {
    height: calc(100dvh - 56px)
  }
  .content-blank{
    padding: 0;
  }
}
</style>

