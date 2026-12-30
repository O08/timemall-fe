<script setup lang="ts">
import { computed, ref } from 'vue';
import OasisOptionModals from './OasisOptionModals.vue';
import { useOasisNavStore } from '../../../shared/stores/oasisNav.store';
import { useUserStore } from '../../../shared/stores/user.store';

import type { OasisAnnounce } from '../../../shared/types/oasis.types';


const props = defineProps<{
  oasis_id: string;
  oasis_announce: Partial<OasisAnnounce>;
}>();

const emit = defineEmits<{
  (e: 'follow-success'): void;
  (e: 'unfollow-success'): void;
}>();

const oasisNavStore = useOasisNavStore();
const userStore = useUserStore();

const modalsRef = ref<InstanceType<typeof OasisOptionModals> | null>(null);

const currentBrandId = computed(() => userStore.identity?.brandId ?? '');

const basePath = computed(() => `/${props.oasis_announce?.handle ?? ''}`);
const subscribeMembershipUrl = computed(() => `${basePath.value}/membership`);
const channelAssistantUrl = computed(() => `${basePath.value}/channels`);
const officeUrl = computed(() => `${basePath.value}/back-office/department`);
const settingUrl = computed(() => `${basePath.value}/setting`);
const equityUrl = computed(() => `${basePath.value}/equity`);


const isInitiator = computed(
  () => currentBrandId.value !== '' && currentBrandId.value === props.oasis_announce?.initiator
);

const isJoined = computed(() =>
  oasisNavStore.joinedOases.some((item) => item.id === props.oasis_id)
);


function closeMenuAndRun(action?: () => void): void {
  action?.();
}
</script>

<template>
  <div class="nav-title mt-3">
    <div class="oasis-more-option-menu dropdown">
      <button type="button" class="btn btn-secondary dropdown-toggle btn-oasis-option" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false">
        <h3>{{ oasis_announce?.title }}</h3>
        <i class="bi bi-caret-down"></i>
      </button>

      <ul class="dropdown-menu">
        <li>
          <router-link :to="subscribeMembershipUrl" class="dropdown-item" active-class="link-active">
            <span class="btn oasis-option">
              <svg xmlns="http://www.w3.org/2000/svg" class="me-1" width="16" height="16" viewBox="0 0 16 16"><path fill="none" stroke="currentColor" d="m4 6l4 4.5L12 6m-4 7.5l6.5-7l-3.5-4H5l-3.5 4z" stroke-width="1"></path></svg>
              订阅会员
            </span>
          </router-link>
        </li>

        <li>
          <a class="dropdown-item" @click.prevent="closeMenuAndRun(() => modalsRef?.openSponsorModal())">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-droplet me-1"></i> 助力部落
            </button>
          </a>
        </li>

        <li>
          <router-link :to="equityUrl" class="dropdown-item" active-class="link-active">
            <span class="btn oasis-option">
              <i class="bi bi-moon-stars me-1"></i> 权益赞助
            </span>
          </router-link>
        </li>

        <li>
          <a class="dropdown-item" @click.prevent="closeMenuAndRun(() => modalsRef?.openCollectAccountModal())">
            <button type="button" class="btn oasis-option">
              <svg  xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="lucide me-1 lucide-coins preview-icon"><path d="M13.744 17.736a6 6 0 1 1-7.48-7.48"/><path d="M15 6h1v4"/><path d="m6.134 14.768.866-.5 2 3.464"/><circle cx="16" cy="8" r="6"/></svg>
              每日收账
            </button>
          </a>
        </li>

        <li v-if="isInitiator">
          <a class="dropdown-item" :href="channelAssistantUrl">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-layers me-1"></i> 频道助手
            </button>
          </a>
        </li>

        <li v-if="!isJoined && oasis_announce?.canAddMember === '1'">
          <a class="dropdown-item" @click.prevent="closeMenuAndRun(() => modalsRef?.followOasis())">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-node-plus me-1"></i> 加入部落
            </button>
          </a>
        </li>

        <li v-if="isJoined && !isInitiator">
          <a class="dropdown-item" @click.prevent="closeMenuAndRun(() => modalsRef?.unfollowOasis())">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-box-arrow-right me-1"></i> 离开部落
            </button>
          </a>
        </li>

        <li v-if="isInitiator">
          <a class="dropdown-item" :href="settingUrl">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-gear me-1"></i> 部落设置
            </button>
          </a>
        </li>

        <li v-if="isInitiator">
          <a class="dropdown-item" @click.prevent="closeMenuAndRun(() => modalsRef?.openAdminWithdrawModal())">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-piggy-bank me-1"></i> 取出资金
            </button>
          </a>
        </li>

        <li v-if="isInitiator">
          <a class="dropdown-item" :href="officeUrl">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-diagram-3 me-1"></i> 后勤服务
            </button>
          </a>
        </li>

        <li  v-if="oasis_announce?.canAddMember === '1' && (isInitiator || (!isInitiator && oasis_announce?.forPrivate === '0'))">
          <a class="dropdown-item" @click.prevent="closeMenuAndRun(() => modalsRef?.openInvitationModal())">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-person-plus me-1"></i> 邀请&招新
            </button>
          </a>
        </li>

        <li>
          <a class="dropdown-item" @click.prevent="closeMenuAndRun(() => modalsRef?.openReportModal())">
            <button type="button" class="btn oasis-option">
              <i class="bi bi-flag me-1"></i> 举报部落
            </button>
          </a>
        </li>
      </ul>
    </div>

    <Teleport to="body">
      <OasisOptionModals
        ref="modalsRef"
        :oasis_announce="oasis_announce"
        :oasis_id="oasis_id"
        :brand_id="currentBrandId"
        @follow-success="emit('follow-success')"
        @unfollow-success="emit('unfollow-success')"
      />
    </Teleport>
  </div>
</template>
<style scoped  lang="scss">
.nav-title{
    height: 40px;
}
.nav-title h3{
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #dbdee1;
}

.oasis-more-option-menu{
  width: 100%;
  background-color: unset;
  color: #dbdee1;
  padding-left: .25rem;
  padding-right: .25rem;
}

.btn-oasis-option{
  display: flex;
  align-items: center;
  color: #dbdee1;
  gap: 6px;
  background-color: unset;
  border: none;
  padding-left: 0.5rem;
  padding-right: 0.5rem;
  max-width: 100%;

  i{
    font-size: 12px;
  }
}
.btn-oasis-option:hover{
  background-color: #2d2c2ce6;
  border: none;
  border-radius: 5px;
}
.btn-oasis-option.btn.show {
  background-color: unset;
}
.nav-title{
  display: flex;
  width: 100%;
}
.nav-title .dropdown-toggle:after {
  content: none;
}

.nav-title .dropdown-menu{
  min-width: 180px;
  top: 100%;
  left: 0.75rem;
  right: auto;
  margin-top: 2px;
  color: #dbdee1;
  background-color: #1a1a1a;
  box-shadow: 0 0 10px #6d757a;
}



.nav-title h3 {
  text-align: left;
  margin-bottom: 0;
  font-size: 16px;
}
.nav-title  .dropdown-item {
  color: #dbdee1;
  box-sizing: border-box;
  cursor: pointer;
  min-height: 32px;
  margin: 2px 0;
  padding: 1px 8px;
  font-size: 14px;
  font-weight: 500;
  line-height: 18px;
}
.oasis-option{
  background: unset;
  color: #dbdee1;
  border: none;
  font-size: 14px;
  font-weight: 500;
}

.oasis-more-option-menu .dropdown-item:hover, .oasis-more-option-menu .dropdown-item:focus,.oasis-more-option-menu .dropdown-item:active {
  background-color: unset;
  color: #fff;
}
.oasis-option{
  display: flex;
  justify-content: space-between;
  flex-direction: row-reverse;
  width: 100%;
  align-items: center;
}
.oasis-more-option-menu .dropdown-item.link-active .oasis-option, .oasis-option:hover{
  background-color: #5865f2;
  color: #fff;
}
</style>

