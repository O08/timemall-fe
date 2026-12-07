<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';

const route = useRoute();
const oasisNavStore = useOasisNavStore();

const inviteExpanded = ref(false);
const joinedExpanded = ref(false);

// 解析当前路由 query 参数中的受邀部落 ID，用于精准高亮当前选中项
const activeInviteId = computed<string | undefined>(() => {
  if (route.path !== '/join-oasis' || typeof route.query.oasis_obj !== 'string') {
    return undefined;
  }
  try {
    return JSON.parse(decodeURIComponent(route.query.oasis_obj)).id;
  } catch {
    try {
      return JSON.parse(route.query.oasis_obj).id;
    } catch {
      return undefined;
    }
  }
});


// 进入或直接刷新 /rainbow/join-oasis 页面时，自动展开「部落邀请」列表
watch(
  () => route.path,
  (path) => {
    if (path === '/join-oasis') {
      inviteExpanded.value = true;
    }
  },
  { immediate: true }
);

const isFinanceActive = computed(() => {
  return ['/finance', '/capital-flow', '/assets-distribution', '/transactions'].includes(route.path);
});


function handleOasisAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = oasisNavStore.oasisAvatarDefault;
  }
}
</script>

<template>
  <col-nav-sub>
    <div class="brand">
      <span class="brand-mark">R</span>
      <div>
        彩虹部落
        <small>RAINBOW TRIBE</small>
      </div>
    </div>

    <div class="nav-sub-container">
      <div class="nav-sub-list">
        <router-link to="/create-oasis" class="nav-link nva-link-default p-2 ms-3 d-flex flex-row align-items-center" active-class="nav-sub-link-active">
          <svg xmlns="http://w3.org" width="24" height="24" viewBox="0 0 24 24">
            <path fill="currentColor" d="M2.73 20.154v-17h9v4h9.54v8.308h-1V8.154h-8.54v3h2.386v1H11.73v3h2.385v1H11.73v3h4.77v1zm1-1h3v-3h-3zm0-4h3v-3h-3zm0-4h3v-3h-3zm0-4h3v-3h-3zm4 12h3v-3h-3zm0-4h3v-3h-3zm0-4h3v-3h-3zm0-4h3v-3h-3zm12.54 15v-2h-2v-1h2v-2h1v2h2v1h-2v2zm-3.77-10v-1h1v1zm0 4v-1h1v1z"/>
          </svg>
          <span>创建部落</span>
        </router-link>

        <router-link to="/finance" :class="{ 'nav-sub-link-active': isFinanceActive }" class="nav-link p-2 ms-3 nva-link-default d-flex flex-row align-items-center">
          <svg xmlns="http://w3.org" width="24" height="24" viewBox="0 0 24 24">
            <path fill="currentColor" d="M19.435 4.065H4.565a2.5 2.5 0 0 0-2.5 2.5v10.87a2.5 2.5 0 0 0 2.5 2.5h14.87a2.5 2.5 0 0 0 2.5-2.5V6.565a2.5 2.5 0 0 0-2.5-2.5m1.5 9.93h-6.42a2 2 0 0 1 0-4h6.42Zm-6.42-5a3 3 0 0 0 0 6h6.42v2.44a1.5 1.5 0 0 1-1.5 1.5H4.565a1.5 1.5 0 0 1-1.5-1.5V6.565a1.5 1.5 0 0 1 1.5-1.5h14.87a1.5 1.5 0 0 1 1.5 1.5v2.43Z"/>
            <circle cx="14.519" cy="11.996" r="1" fill="currentColor"/>
          </svg>
          <span>账户</span>
        </router-link>

        <a class="collapse-ctl nav-link ms-1 text-decoration-none"  role="button" :aria-expanded="inviteExpanded"
          aria-controls="collapseInvitedOasis" @click.prevent="inviteExpanded = !inviteExpanded">
          <span class="bi feed-item-collapse ms-0">部落邀请</span>
        </a>
        <div v-show="inviteExpanded" id="collapseInvitedOasis">
          <router-link  v-for="invite in oasisNavStore.invitedOases"
            :key="invite.id"  class="nav-link p-2 ms-3 d-flex flex-row align-items-center"
            :class="{
              'nav-sub-link-active': invite.id == activeInviteId,
              'nva-link-default': invite.id != activeInviteId
            }"
            :to="{ path: '/join-oasis', query: { oasis_obj: JSON.stringify(invite) } }">
            <div class="oasis-avatar-wrapper">
              <img class="oasis-avatar-tiny" :src="invite.avatar || oasisNavStore.oasisAvatarDefault"  @error.once="handleOasisAvatarError"/>
            </div>
            <span>{{ invite.title }}</span>
          </router-link>
        </div>

        <!-- 已加入部落 -->
        <a class="collapse-ctl nav-link ms-1 text-decoration-none" role="button"
          :aria-expanded="joinedExpanded" aria-controls="collapseJoinedOasis"
          @click.prevent="joinedExpanded = !joinedExpanded">
          <span class="bi feed-item-collapse ms-0">已加入部落</span>
        </a>
        <div v-show="joinedExpanded" id="collapseJoinedOasis">
          <a  v-for="oasis in oasisNavStore.joinedOases" :key="oasis.id" :href="'/' + oasis.handle" class="nav-link p-2 ms-3 nva-link-default d-flex flex-row align-items-center">
            <div class="oasis-avatar-wrapper">
              <img class="oasis-avatar-tiny" :src="oasis.avatar || oasisNavStore.oasisAvatarDefault"  @error.once="handleOasisAvatarError"/>
            </div>
            <div class="link-title ms-2">{{ oasis.title }}</div>
          </a>
        </div>
      </div>
    </div>
  </col-nav-sub>
</template>

<style scoped lang="scss">

.nav-sub-container {
  overflow-y: scroll;
  height: calc(100% - 60px);
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  .nav-link {
    margin-bottom: 2px;
    margin-right: 12px;
    font-size: 14px;
    font-weight: 400;
    cursor: pointer;

    span {
      padding-left: 10px;
    }

    .link-title {
      width: 200px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.nva-link-default {
  color: #757a81;

  &:hover,
  &.nav-sub-link-active {
    background-color: rgba(45, 44, 44, 0.9);
    color: rgba(255, 255, 255, 0.7);
    border-radius: 5px;

    svg path {
      fill: rgba(255, 255, 255, 0.7);
    }
  }
}

.nav-sub-link-active {
  background-color: rgba(45, 44, 44, 0.9);
  color: rgba(255, 255, 255, 0.7);
  border-radius: 5px;

  svg path {
    fill: rgba(255, 255, 255, 0.7);
  }
}

.feed-item-collapse::before {
  content: "\f285";
  margin-right: 5px;
}

.feed-item-collapse,
.feed-item-collapse::before {
  color: #757a81;
}

.collapse-ctl:not([aria-expanded="false"]) {
  .feed-item-collapse::before {
    content: "\f282";
  }
}

.oasis-avatar-wrapper,
.oasis-avatar-tiny {
  width: 32px;
  height: 32px;
  border-radius: 18px;
  position: relative;
  flex-shrink: 0;
}

.oasis-avatar-tiny {
  object-fit: cover;
}

#collapseInvitedOasis span {
  white-space: nowrap;
  text-overflow: ellipsis;
  width: 200px;
  overflow: hidden;
}
.brand {
  align-items: center;
  display: flex;
  font-size: 17px;
  font-weight: 700;
  gap: 11px;
  margin: 0 8px 24px;
  padding-top: 24px;
  padding-left: 10px;
}
.brand-mark {
  align-items: center;
  background:
    linear-gradient(#151717, #151717) padding-box,
    linear-gradient(135deg, #70d7ff, #71e4c9 42%, #ebdc65 70%, #d98ce8) border-box;
  border: 2px solid transparent;
  border-radius: 11px 5px 11px 5px;
  display: flex;
  height: 36px;
  justify-content: center;
  width: 36px;
}
.brand div {
  display: flex;
  flex-direction: column;
}
.brand small {
  color: #565b59;
  font-size: 7px;
  letter-spacing: 0.16em;
}
.nav-sub-list{
  margin-bottom: 40px;
}
</style>
