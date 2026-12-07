<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { oasisApi } from '../../shared/api/oasis.api';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';
import { useAlert } from '../../shared/composables/useAlert';
import { vThrottleClick } from '../../shared/directives/throttleClick';


interface OasisInvitationInfo {
  id?: string;
  oasisId?: string;
  title?: string;
  subTitle?: string;
  avatar?: string;
  initiator?: string;
  membership?: number | string;
  maxMembers?: number | string;
  [key: string]: unknown;
}

const JOIN_ERROR_MAP: Record<number, string> = {
  40030: '部落已停止招新，加入失败！',
  40032: '已转为私密部落，加入失败！',
  40033: '已加入部落，请不要重复操作！',
  40009: '部落已满员，加入失败！',
};

const route = useRoute();
const oasisNavStore = useOasisNavStore();
const { showAlert } = useAlert();

const currentOasis = ref<OasisInvitationInfo>({});
const disableAcceptBtn = ref(false);
const disableDelBtn = ref(false);
const submitting = ref(false);

function parseOasisFromQuery(): void {
  disableAcceptBtn.value = false;
  disableDelBtn.value = false;

  const raw = route.query.oasis_obj;
  if (!raw || typeof raw !== 'string') {
    currentOasis.value = {};
    return;
  }

  try {
    const jsonStr = raw.includes('%') ? decodeURIComponent(raw) : raw;
    currentOasis.value = JSON.parse(jsonStr);
  } catch (err) {
    console.error('解析部落邀请参数失败:', err);
    currentOasis.value = {};
  }
}

watch(() => route.query.oasis_obj, parseOasisFromQuery, { immediate: true });

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target && target.src !== oasisNavStore.oasisAvatarDefault) {
    target.src = oasisNavStore.oasisAvatarDefault;
  }
}

function handleAgreeToJoin(): void {
  const joinId = currentOasis.value.id;
  if (!joinId || disableAcceptBtn.value || submitting.value) return;

  submitting.value = true;
  oasisApi
    .acceptOasisInvitation(joinId)
    .then(async ({ data }) => {
      if (data.code == 200) {
        disableAcceptBtn.value = true;
        disableDelBtn.value = true;
        showAlert('已成功加入部落！');
        await oasisNavStore.loadSubNav();
        return;
      }

      const msg =
        JOIN_ERROR_MAP[data.code] ??
        `操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${data.message || '未知错误'}`;
      showAlert(msg);
    })
    .catch(() => showAlert('网络异常或系统繁忙，请稍后再试。'))
    .finally(() => {
      submitting.value = false;
    });
}

function handleRemoveInvitation(): void {
  const joinId = currentOasis.value.id;
  if (!joinId || disableDelBtn.value || submitting.value) return;

  submitting.value = true;
  oasisApi
    .removeOasisInvitation(joinId)
    .then(async ({ data }) => {
      if (data.code == 200) {
        disableAcceptBtn.value = true;
        disableDelBtn.value = true;
        showAlert('已删除该部落邀请。');
        await oasisNavStore.loadSubNav();
      } 
      if (data.code != 200) {
        showAlert(`操作失败，异常信息：${data.message || '未知错误'}`);
      }
    })
    .catch(() => showAlert('网络异常或系统繁忙，请稍后再试。'))
    .finally(() => {
      submitting.value = false;
    });
}
</script>


<template>
  <div class="oasis-info-container">
    <div class="oasis-info-header d-flex flex-row gap-2 justify-content-between">
      <div class="oasis-base-wrapper d-flex">
        <div class="oasis-base">
          <div class="oasis-base-title d-flex">
            <a :href="'/rainbow/oasis/home?oasis_id=' + currentOasis.oasisId" class="url-link">
              <div class="oasis-base__name">{{ currentOasis.title }}</div>
            </a>
            <div class="ms-2 oasis-base__icon">
              <svg width="24" height="24" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M14 25.1134C11.9217 24.6582 10.0614 23.5063 8.7276 21.8488C7.39379 20.1912 6.66659 18.1276 6.66659 16C6.66659 13.8725 7.39379 11.8088 8.7276 10.1513C10.0614 8.49371 11.9217 7.34185 14 6.88669V1.82202C10.58 2.30035 7.44814 3.99879 5.18169 6.60429C2.91525 9.20978 1.66699 12.5467 1.66699 16C1.66699 19.4533 2.91525 22.7903 5.18169 25.3958C7.44814 28.0012 10.58 29.6997 14 30.178V25.1134ZM18 1.82202V6.88669C20.0783 7.34185 21.9386 8.49371 23.2724 10.1513C24.6063 11.8088 25.3335 13.8725 25.3335 16C25.3335 18.1276 24.6063 20.1912 23.2724 21.8488C21.9386 23.5063 20.0783 24.6582 18 25.1134V30.178C21.42 29.6997 24.5519 28.0012 26.8183 25.3958C29.0848 22.7903 30.3331 19.4533 30.3331 16C30.3331 12.5467 29.0848 9.20978 26.8183 6.60429C24.5519 3.99879 21.42 2.30035 18 1.82202Z"
                  stroke="#68A4FD" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
          </div>
          <span class="help-text oasis-base__sub-title">{{ currentOasis.subTitle }}</span>
        </div>
      </div>
      <img :key="currentOasis.id" class="oasis-avatar-sm"
        :src="currentOasis.avatar || oasisNavStore.oasisAvatarDefault"
        @error="handleAvatarError"/>

    </div>

    <div class="oasis-info-body">
      <div class="oasis-info-item d-flex mb-2">
        <div class="help-text oasis-info-detail">邀请人</div>
        <span class="detail-content">{{ currentOasis.initiator }}</span>
      </div>
      <div class="oasis-info-item d-flex">
        <div class="help-text oasis-info-detail">成员</div>
        <span class="detail-content">{{ currentOasis.membership }}/{{ currentOasis.maxMembers }}</span>
      </div>
    </div>

    <div class="oasis-info-option d-flex justify-content-center mt-4">
      <button  type="button"  class="btn"
        :disabled="disableDelBtn || submitting"
        :class="{
          disabled: disableDelBtn || submitting,
          'btn-danger': !disableDelBtn,
          'btn-secondary': disableDelBtn
        }"
        v-throttle-click="handleRemoveInvitation">
        删除
      </button>

      <button  type="button"  class="btn ms-5"
        :disabled="disableAcceptBtn || submitting"
        :class="{
          disabled: disableAcceptBtn || submitting,
          'btn-primary': !disableAcceptBtn,
          'btn-secondary': disableAcceptBtn
        }"
        v-throttle-click="handleAgreeToJoin">
        接受
      </button>
    </div>
  </div>
</template>

<style lang="scss">
.oasis-info-container {
  min-width: 200px;
  margin-top: 60px;
  margin-right: 10%;
  margin-left: 10%;

  .detail-content{
    font-size: 12px;
    word-break: break-word;
  }
  .oasis-base__name{
    font-size: 18px;
    font-weight: 500;
    word-break: break-word;
  }

  .oasis-avatar-sm {
    width: 80px;
    height: 80px;
    border-radius: 5px;
    object-fit: cover;
    flex-shrink: 0;
  }

  .oasis-info-header,
  .oasis-info-body {
    border-bottom: 1px solid #4d515445;
    padding: 1rem;
  }

  .oasis-info-detail {
    width: 80px;
  }

  .help-text {
    color: #949ba4;
    font-size: 12px;
  }
  .oasis-base__sub-title{
    word-break: break-word;
  }

}

@media (min-width: 768px) and (max-width: 1024px) {
  .oasis-info-container {
    margin-left: 0px;
    margin-right: 0px;
  }
}

@media (max-width: 767.98px) {
  .oasis-info-container {
    margin-left: 0px;
    margin-right: 0px;
  }
  .oasis-info-container .oasis-base__name{
    font-size: 14px;
  }
  .oasis-base__icon{
    display: none;
  }
}
</style>
