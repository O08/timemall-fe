<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import MainNav from './components/MainNav.vue';
import SubNav from './components/SubNav.vue';
import FeedbackOffcanvas from '../shared/components/FeedbackOffcanvas.vue';
import GlobalAlert from '../shared/components/GlobalAlert.vue';
import { SseEventBusScene } from '../shared/constants/tm.constant';
import { PRIVATE_SSE_MESSAGE_EVENT, useSse, type SseMessage } from '../shared/composables/useSse';
import { usePrivateFriendsStore } from './stores/private-friends.store';

const mobileNavOpen = ref(false);
const feedbackVisible = ref(false);
const route = useRoute();
const privateFriendsStore = usePrivateFriendsStore();
const isMobileMessagesList = computed(
  () => route.name === 'PrivateMessages' && !route.params.friendId
);

watch(
  () => route.fullPath,
  () => {
    mobileNavOpen.value = false;
  }
);

function openFeedback() {
  mobileNavOpen.value = false;
  feedbackVisible.value = true;
}

function handleSseMessage(message: SseMessage): void {
  if (message.scene !== SseEventBusScene.PRIVATE) {
    return;
  }

  const senderId = message.from === undefined ? '' : String(message.from);
  const currentFriendId =
    route.name === 'PrivateMessages' ? String(route.params.friendId || '') : '';

  if (senderId && senderId !== currentFriendId) {
    privateFriendsStore.recordIncomingMessage(senderId);
  }
  window.dispatchEvent(new CustomEvent(PRIVATE_SSE_MESSAGE_EVENT, { detail: message }));
}

useSse(handleSseMessage);
</script>

<template>
  <!-- 移动端抽屉遮罩层 -->
  <div v-if="mobileNavOpen" class="offcanvas-backdrop fade show d-md-none" style="z-index: 1040" @click="mobileNavOpen = false">
  </div>

  <col-container>
    <!-- 双栏导航在平板与电脑常驻显示，手机端以抽屉形式展开 -->
    <div class="sidebar-drawer" :class="{ 'is-open': mobileNavOpen, 'is-messages-list': isMobileMessagesList }">
      <MainNav :disable-popovers="isMobileMessagesList"  @open-feedback="openFeedback"/>
      <SubNav />
    </div>

    <!-- 右侧主视图区域 -->
    <col-content>
      <router-view v-slot="{ Component }">
        <KeepAlive :include="['FlierInboxView', 'MessagesView']">
          <component :is="Component" @open-mobile-nav="mobileNavOpen = true" />
        </KeepAlive>
      </router-view>
    </col-content>
  </col-container>

  <!-- 独立反馈抽屉组件 -->
  <FeedbackOffcanvas v-model="feedbackVisible" />
  <GlobalAlert />
</template>

<style lang="scss">
@media (max-width: 767.98px) {
  .sidebar-drawer.is-messages-list {
    bottom: 60px;
    width: 100%;
    max-width: none;
    height: calc(100dvh - 60px);
    transform: none;
    transition: none;
  }

  .sidebar-drawer.is-messages-list col-nav-main {
    display: none;
  }

  .sidebar-drawer.is-messages-list col-nav-sub {
    width: 100%;
    height: 100%;
    flex: 1;
  }
}
</style>
