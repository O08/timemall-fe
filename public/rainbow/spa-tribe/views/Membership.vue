<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Modal } from 'bootstrap';
import { membershipApi } from '../api/membership.api';
import { useOasisStore } from '../stores/oasis.store';
import { useAlert } from '../../shared/composables/useAlert';
import { getDayName } from '../../shared/utils/common.util';
import { vThrottleClick } from '../../shared/directives/throttleClick';
import type { MembershipCardType, MembershipTierItem } from '../types/membership.types';
import { useDelayedLoading } from '../../shared/composables/useDelayedLoading';


const route = useRoute();
const oasisStore = useOasisStore();
const { showAlert } = useAlert();

// 生成唯一实例 ID，防止月卡/年卡 radio label 冲突
const cycleInsId = useId();

// 页面状态
const submitting = ref(false);
const currentCardType = ref<MembershipCardType>('monthly');
const tiers = ref<MembershipTierItem[]>([]);

const {
  showSkeleton: showPageSkeleton,
  isFinished: initFinish,
  startLoading: startPageLoading,
  finishLoading: finishPageLoading
} = useDelayedLoading({ delay: 150, minDuration: 300 });

// 待订阅的会员订单信息
const pendingOrder = reactive({
  tierId: '',
  tierName: '',
  cardType: 'monthly' as MembershipCardType,
  totalPrice: ''
});

const focusModalEl = ref<HTMLElement | null>(null);
let focusModal: Modal | null = null;

const activeHandle = computed(
  () => oasisStore.announce?.handle || String(route.params.oasisHandle ?? '')
);

// 计算月卡/年卡总价（自动去除末尾 .00）
function calcTotalPrice(price: string): string {
  const cycle = currentCardType.value === 'monthly' ? 1 : 12;
  return (Number(price) * cycle).toFixed(2).replace(/\.00$/, '');
}

// 判断该套餐当前是否处于已开通有效期内
function isTierActive(tier: MembershipTierItem): boolean {
  if (!tier.endAt) return false;
  return new Date() < new Date(tier.endAt);
}

function formatEndDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  return getDayName(dateStr);
}

// 套餐封面图加载失败兜底
function markImageBroken(event: Event): void {
  const target = event.target as HTMLElement | null;
  target?.classList.add('is-broken');
}

async function loadMembershipTiers(): Promise<void> {
  if (!oasisStore.oasisId) return;
  try {
    const res = await membershipApi.fetchSellingTiers(oasisStore.oasisId);
    if (res.data.code === 200) {
      tiers.value = res.data.tier ?? [];
    } else {
      showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${res.data.message ?? ''}`);
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${errMsg}`);
  } finally {
    await finishPageLoading();
  }
}

function openSubscribeModal(tier: MembershipTierItem): void {
  pendingOrder.tierId = tier.tierId;
  pendingOrder.tierName = tier.tierName;
  pendingOrder.cardType = currentCardType.value;
  pendingOrder.totalPrice = calcTotalPrice(tier.price);
  focusModal?.show();
}

function closeSubscribeModal(): void {
  focusModal?.hide();
}

async function confirmSubscribe(): Promise<void> {
  if (!pendingOrder.tierId || submitting.value) return;
  submitting.value = true;
  try {
    const res = await membershipApi.subscribeTier({
      tierId: pendingOrder.tierId,
      cardType: pendingOrder.cardType
    });
    const { code, message } = res.data;

    if (code === 200) {
      await loadMembershipTiers();
      await oasisStore.reloadChannelList();
      closeSubscribeModal();
      showAlert('订阅成功！专属频道已为您解锁');
      return;
    }

    if (code === 40007) {
      showAlert('余额不足');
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

onMounted(() => {
  if (focusModalEl.value) {
    focusModal = new Modal(focusModalEl.value);
  }
});

watch(
  () => oasisStore.oasisId,
  (newId) => {
    if (newId) {
      startPageLoading();
      loadMembershipTiers();
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  focusModal?.dispose();
});
</script>

<template>
  <div class="content-wrapper w-100">
    <Transition name="fade" mode="out-in">
        
      <div v-if="showPageSkeleton" key="skeleton"class="content-core">
        <div class="pay-cycle mb-4">
          <div class="skeleton-pill shimmer"></div>
        </div>
        <div class="row g-2 g-md-3 row-cols-1 row-cols-lg-2 row-cols-xl-3">
          <div v-for="n in 6" :key="n" class="col">
            <div class="tier-card is-skeleton">
              <div class="tier-img-container shimmer"></div>
              <div class="tier-info">
                <div class="skeleton-line w-50 h-24 shimmer"></div>
                <div class="skeleton-line w-40 h-32 shimmer mt-1"></div>
                <div class="skeleton-btn shimmer mt-2"></div>
                <div class="skeleton-line w-100 h-14 shimmer mt-3"></div>
                <div class="skeleton-line w-75 h-14 shimmer"></div>
                <div class="skeleton-line w-60 h-14 shimmer mt-2"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="!initFinish" key="pending"></div>

      <div v-else-if="tiers.length === 0" key="empty" class="content-blank">
        <div class="not-found-resource">
          <img src="https://d13-content.oss-cn-hangzhou.aliyuncs.com/common/image/not-found-result.png" alt="bluvarri-service-not-found" />
          <h4>内容筹备中，敬请期待</h4>
          <a v-if="oasisStore.isInitiator" :href="`/${activeHandle}/setting-membership`">
            <button style="font-size: 13px;" type="button" class="btn-subscrible-now mt-2">配置套餐</button>
          </a>
        </div>
      </div>

      <div v-else key="content" class="content-core">
        <div class="pay-cycle mb-4">
          <div class="pay-cycle-box">
            <div>
              <input type="radio" value="monthly"  v-model="currentCardType" :id="`${cycleInsId}-monthly`" :name="`${cycleInsId}-cycle`" class="btn-check" autocomplete="off" />
              <label class="btn radio-label" :for="`${cycleInsId}-monthly`">月卡</label>
            </div>
            <div class="ms-2">
              <input type="radio" value="yearly" :id="`${cycleInsId}-yearly`" v-model="currentCardType" :name="`${cycleInsId}-cycle`"  class="btn-check" autocomplete="off" />
              <label class="btn radio-label" :for="`${cycleInsId}-yearly`">年卡</label>
            </div>
          </div>
        </div>

        <div class="row g-2 g-md-3 row-cols-1 row-cols-lg-2 row-cols-xl-3">
          <div v-for="membershipTier in tiers" :key="membershipTier.tierId" class="col">
            <div class="tier-card" :class="{ 'is-subscribed': isTierActive(membershipTier) }">
              <div class="tier-img-container">
                <img :src="membershipTier.thumbnail" :alt="membershipTier.tierName" @error="markImageBroken" />
                <div class="tier-img-placeholder">
                  <svg xmlns="http://www.w3.org/2000/svg"  width="32" height="32" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" d="m4 6l4 4.5L12 6m-4 7.5l6.5-7l-3.5-4H5l-3.5 4z" stroke-width="1"></path></svg>
                </div>
                <span v-if="isTierActive(membershipTier)" class="tier-active-badge">
                  <i class="bi bi-patch-check-fill me-1"></i>已开通
                </span>
              </div>

              <div class="tier-info">
                <div class="tier-info__head">
                  <div class="tierInfoHead-wrp">
                    <div class="tier-info__name">{{ membershipTier.tierName }}</div>
                    <div class="tier-info__price">
                      <span class="tier-price">¥{{ calcTotalPrice(membershipTier.price) }}</span>
                      <span class="tier-cycle-unit">/{{ currentCardType === 'monthly' ? '月' : '年' }}</span>
                    </div>
                  </div>
                </div>
                <!-- 操作按钮状态 -->
                <div class="tier-info__cta">
                  <button v-if="membershipTier.features.length > 0 && !isTierActive(membershipTier)"
                    v-throttle-click="() => openSubscribeModal(membershipTier)" type="button" class="btn-subscrible-now">
                    立即开通
                  </button>
                  <button v-else-if="membershipTier.features.length > 0 && isTierActive(membershipTier)" type="button" class="btn-subscrible-now is-active-tier" disabled>
                    {{ formatEndDate(membershipTier.endAt) }}到期
                  </button>
                  <button v-else type="button" class="btn-subscrible-now is-preparing" disabled>
                    筹备中
                  </button>
                </div>
                <!-- 描述与开放频道列表 -->
                <div class="tier-info__body">
                  <div class="tier-description">
                    {{ membershipTier.tierDescription }}
                  </div>

                  <div v-if="membershipTier.features.length > 0" class="features">
                    <div class="features__title">订阅后开放频道：</div>
                    <div class="features_list">
                      <div v-for="feature in membershipTier.features" :key="feature.channelId" class="features_item">
                        <i class="bi bi-check me-1" style="color: #3fb950"></i>
                        <span>{{ feature.channelName }}</span>
                      </div>
                    </div>
                  </div>

                  <div v-if="membershipTier.features.length > 2" class="dropup mt-1">
                    <button type="button" class="btn-dropdown dropdown-toggle bg-transparent p-0" data-bs-toggle="dropdown" aria-expanded="false">
                      查看所有频道 ({{ membershipTier.features.length }})
                    </button>

                    <div class="dropdown-menu">
                      <div class="feature-list-menu">
                        <div v-for="feature in membershipTier.features" :key="feature.channelId" class="features_item">
                          <i class="bi bi-check me-1" style="color: #3fb950"></i>
                          <span>{{ feature.channelName }}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <div class="modal-container">
      <div ref="focusModalEl" class="modal fade focus-modal" data-bs-backdrop="static" data-bs-keyboard="false" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content">

            <div class="d-flex text-center flex-column alert-info px-4 pb-4 pt-3">
              <div class="modal-icon-ring mx-auto mb-3">
                <svg xmlns="http://www.w3.org/2000/svg"  width="32" height="32" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" d="m4 6l4 4.5L12 6m-4 7.5l6.5-7l-3.5-4H5l-3.5 4z" stroke-width="1"></path></svg>
              </div>

              <span class="fw-bold mb-1 modal-head d-block">确认会员信息</span>
              <p class="modal-subtext mb-3">开通后将立即解锁会员专属频道权限</p>
              <!-- 订单详情摘要卡片 -->
              <div class="order-summary-box text-start mb-4">
                <div class="summary-row">
                  <span class="summary-label">会员</span>
                  <span class="summary-value text-truncate">{{ pendingOrder.tierName }}</span>
                </div>
                <div class="summary-row">
                  <span class="summary-label">卡种</span>
                  <span class="summary-value">
                    {{ pendingOrder.cardType === 'monthly' ? '月卡' : '年卡' }}
                  </span>
                </div>
                <div class="summary-divider"></div>
                <div class="summary-row align-items-baseline">
                  <span class="summary-label">实付金额</span>
                  <span class="summary-price">¥{{ pendingOrder.totalPrice }}</span>
                </div>
              </div>

              <div class="d-flex justify-content-center gap-3">
                <button  @click="closeSubscribeModal" :disabled="submitting" type="button" class="btn btn-cancel">
                  取消操作
                </button>
                <button v-throttle-click="confirmSubscribe" :disabled="submitting" type="button" class="btn btn-confirm">
                  <span v-if="submitting"  class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  {{ submitting ? '正在开通...' : '确认支付并开通' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.content-core {
  --gutterWidth: 12px;
  padding: 50px var(--gutterWidth);
  margin: 0 0 96px;

  @media (min-width: 768px) and (max-width: 1399px) {
    --gutterWidth: 16px;
  }

  @media (max-width: 767px) {
    --gutterWidth: 12px;
  }
}

/* ==================== Skeleton 骨架屏样式 ==================== */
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
  animation: skeleton-shimmer 1.6s infinite linear;
}

.skeleton-pill {
  width: 156px;
  height: 48px;
  border-radius: 32px;
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.skeleton-line {
  border-radius: 6px;

  &.h-14 {
    height: 14px;
  }
  &.h-24 {
    height: 24px;
  }
  &.h-32 {
    height: 32px;
  }
}

.skeleton-btn {
  width: 100%;
  height: 38px;
  border-radius: 6px;
}

.pay-cycle {
  display: flex;
  justify-content: center;
  align-items: center;
}

.pay-cycle-box {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  border-radius: 32px;
  padding: 6px 12px;
  color: #fff;
  font-weight: 600;
  border: 1px solid #484f58;
  background-color: rgba(255, 255, 255, 0.02);
}

.btn-check + .btn {
  border: none;
  border-radius: 24px;
  outline: none;
  box-shadow: none;
  color: #fff;
  font-weight: 500;
  font-size: 16px;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.btn-check:checked + .btn,
.btn-check + .btn:hover {
  background-color: #5865f2;
  color: #fff;
}

.tier-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0;
  overflow: hidden;
  border-radius: 12px;
  background-color: #4e50584d;
  border: 1px solid rgba(255, 255, 255, 0.06);
  transition:
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.28s ease,
    box-shadow 0.28s ease,
    background-color 0.28s ease;

  &:not(.is-skeleton):hover {
    transform: translateY(-6px);
    background-color: rgba(86, 89, 99, 0.38);
    border-color: rgba(147, 115, 238, 0.55);
    box-shadow:
      0 14px 32px rgba(0, 0, 0, 0.42),
      0 0 0 1px rgba(147, 115, 238, 0.22);

    .tier-img-container img {
      transform: scale(1.05);
    }

    .tier-img-placeholder i {
      transform: scale(1.08);
      color: #9373ee;
    }

    .tier-info__name {
      color: #dfd2eb;
    }
  }

  &.is-subscribed {
    border-color: rgba(63, 185, 80, 0.3);

    &:hover {
      border-color: rgba(63, 185, 80, 0.6);
      box-shadow:
        0 14px 32px rgba(0, 0, 0, 0.42),
        0 0 0 1px rgba(63, 185, 80, 0.2);
    }
  }
}

.tier-img-container {
  position: relative;
  display: block;
  width: 100%;
  padding-top: 75%;
  background-color: #1f2023;
  overflow: hidden;

  img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 25%;
    transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);

    &.is-broken {
      display: none;
    }
  }

  .tier-img-placeholder {
    display: none;
    position: absolute;
    inset: 0;
    align-items: center;
    justify-content: center;
    color: #52525b;

    i {
      font-size: 40px;
      transition: transform 0.3s ease, color 0.3s ease;
    }
  }

  .tier-img-placeholder:first-child,
  img.is-broken + .tier-img-placeholder {
    display: flex;
  }
}

.tier-active-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: #3fb950;
  background: rgba(15, 23, 18, 0.82);
  border: 1px solid rgba(63, 185, 80, 0.45);
  backdrop-filter: blur(6px);
}

.tier-info {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  overflow: hidden;
  gap: 12px;
  padding: 16px;
}

.tier-info__head {
  flex: 0 1 auto;
}

.tierInfoHead-wrp {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
}

.tier-info__name {
  margin: 0;
  font-size: 22px;
  font-weight: 500;
  line-height: 26px;
  color: #c4b1d4;
  word-break: break-all;
  transition: color 0.25s ease;
}

.tier-info__price {
  display: flex;
  align-items: baseline;
  margin-top: 2px;
}

.tier-price {
  font-size: 2rem;
  font-weight: 700;
  line-height: 2.5rem;
  color: #fff;
}

.tier-cycle-unit {
  font-size: 13px;
  color: #8b949e;
  margin-left: 4px;
}

.tier-info__cta {
  flex: 0 1 auto;
}

.tier-info__body {
  flex: 1 1 auto;
}

.tier-description {
  overflow-wrap: break-word;
  word-break: break-word;
  font-size: 14px;
  line-height: 18px;
  color: #dbdee1;
}

.features {
  display: flex;
  gap: 4px !important;
  justify-content: flex-start;
  align-items: flex-start;
  flex-direction: column;
  padding-top: 1rem;
}

.features_item {
  font-size: 14px;
  font-weight: 500;
  color: #8b949e;
  display: flex;
  align-items: center;
}

.features__title {
  font-weight: 600;
  font-size: 14px;
  line-height: 20px;
  color: #c4b1d4;
}

.btn-subscrible-now {
  color: #fff;
  box-shadow: none;
  border: none;
  border-radius: 6px;
  outline: none;
  padding: 8px 12px;
  font-size: 15px;
  font-weight: 600;
  background-color: #9373ee;
  width: 100%;
  transition: background-color 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) {
    background-color: #a68af5;
    box-shadow: 0 4px 14px rgba(147, 115, 238, 0.4);
  }

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  &.is-active-tier {
    background-color: rgba(63, 185, 80, 0.16);
    color: #3fb950;
    border: 1px solid rgba(63, 185, 80, 0.35);
    cursor: default;
  }

  &.is-preparing {
    background-color: rgba(255, 255, 255, 0.08);
    color: #8b949e;
    cursor: not-allowed;
  }
}

.tier-card .btn-dropdown {
  cursor: pointer;
  box-sizing: border-box;
  flex-shrink: 0;
  margin-right: 4px;
  margin-bottom: 4px;
  user-select: none;
  transition: color 0.15s ease;
  border: 1px solid transparent;
  color: #38bdf8;
  font-size: 12px;
  font-weight: 500;
  outline: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 32px;

  &:hover {
    color: #7dd3fc;
  }
}

.tier-card .dropdown-menu {
  --bs-dropdown-min-width: 12rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #dbdee1;
  background-color: #111214;
}

.tier-card .dropdown-toggle::after {
  content: none;
}

.features_list {
  flex-shrink: 1;
  max-height: 62px;
  overflow: hidden;
}

.feature-list-menu {
  min-width: 236px;
  padding: 12px;
  max-height: 232px;
  overflow-y: auto;
}

/* ==================== Focus Modal 订阅确认弹窗 ==================== */
.focus-modal {
  .modal-content {
    position: relative;
    background: linear-gradient(145deg, #27272a 0%, #141416 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    box-shadow: 0 24px 48px rgba(0, 0, 0, 0.65);
    color: #f8fafc;
    overflow: hidden;
  }
  .modal-icon-ring {
    width: 64px;
    height: 64px;
    margin-top: 20px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle, rgba(147, 115, 238, 0.25) 0%, rgba(147, 115, 238, 0.06) 70%);
    border: 1px solid rgba(147, 115, 238, 0.35);
    color: #b19af3;
    font-size: 28px;
  }

  .modal-head {
    font-size: 1.15rem;
    letter-spacing: 0.2px;
    color: #fff;
  }

  .modal-subtext {
    font-size: 13px;
    color: #8b949e;
  }

  .order-summary-box {
    background: rgba(0, 0, 0, 0.32);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    font-size: 13px;
  }

  .summary-label {
    color: #8b949e;
    flex-shrink: 0;
  }

  .summary-value {
    color: #e4e4e7;
    font-weight: 500;
  }

  .summary-divider {
    height: 1px;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.12);
    margin: 2px 0;
  }

  .summary-price {
    font-size: 20px;
    font-weight: 700;
    color: #b19af3;
  }

  .btn-cancel {
    flex: 1;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 8px;
    color: #cbd5e1;
    font-size: 14px;
    font-weight: 500;
    padding: 10px 16px;
    transition: all 0.15s ease;

    &:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
  }

  .btn-confirm {
    flex: 1.3;
    background: linear-gradient(135deg, #9373ee 0%, #7c5fd9 100%);
    border: none;
    border-radius: 8px;
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    padding: 10px 16px;
    transition: all 0.15s ease;

    &:hover:not(:disabled) {
      opacity: 0.94;
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(147, 115, 238, 0.35);
    }

    &:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
  }
}

/* ==================== 空状态 ==================== */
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

  img {
    height: 145px;
    background-repeat: no-repeat;
    background-size: contain;
  }

  h4 {
    font-size: 15px;
    line-height: 1.25;
    font-weight: 600;
    margin-bottom: 8px;
    color: #b5bac1;
  }

  .btn-subscrible-now {
    width: auto;
    padding: 8px 24px;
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
