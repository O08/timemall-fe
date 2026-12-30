<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Popover } from 'bootstrap';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';
import OasisCommunityDirectory from '../components/OasisCommunityDirectory.vue';
import { useOasisStore } from '../stores/oasis.store';
import AccountMenu from '../../shared/components/AccountMenu.vue';


const emit = defineEmits<{
  (e: 'open-feedback'): void;
}>();

const oasisNavStore = useOasisNavStore();
const oasisStore = useOasisStore();

const navElement = ref<HTMLElement | null>(null);
const communityDirectoryRef = ref<InstanceType<typeof OasisCommunityDirectory> | null>(null);
const popovers: Popover[] = [];


function handleOasisAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = oasisNavStore.oasisAvatarDefault;
  }
}

function goBack(): void {
  window.history.back();
}

function handleOpenDirectory(): void {
  communityDirectoryRef.value?.openModal();
}

function handleFeedbackClick(): void {
  emit('open-feedback');
}

function initPopovers(): void {
  popovers.forEach((popover) => popover.dispose());
  popovers.length = 0;

  const navLinks = navElement.value?.querySelectorAll<HTMLElement>('[data-bs-toggle="popover"]');
  navLinks?.forEach((element) => {
    popovers.push(
      new Popover(element, {
        container: 'body',
        content: element.dataset.bsContent || '',
        customClass: 'custom-popover',
        placement: 'right',
        trigger: 'hover'
      })
    );
  });
}

// 自动合并“已加入部落”与“当前正在浏览但未加入的临时部落”
const navOasis = computed(() => {
  const joined = oasisNavStore.joinedOases;
  const currentId = oasisStore.oasisId;
  const currentAnnounce = oasisStore.announce;

  // 当前不在任何部落中，或部落数据尚未加载完
  if (!currentId || !currentAnnounce?.handle) {
    return joined;
  }

  // 当前部落已在“已加入列表”中，直接返回原列表
  const alreadyJoined = joined.some((item) => String(item.id) === String(currentId));
  if (alreadyJoined) {
    return joined;
  }

  // 当前部落未加入：在列表顶部临时展示该部落
  const tempOasis = {
    id: currentId,
    handle: currentAnnounce.handle,
    title: currentAnnounce.title || '未加入部落',
    avatar: currentAnnounce.avatar || '',
    isTemporary: true
  };

  return [tempOasis, ...joined];
});

onMounted(() => {
  initPopovers();
});

watch(
  () => navOasis.value.map((item) => `${item.id}-${item.title}-${item.isTemporary}`).join(','),
  async () => {
    await nextTick();
    initPopovers();
  },
  { immediate: true }
);


onBeforeUnmount(() => {
  popovers.forEach((popover) => popover.dispose());
});
</script>

<template>
  <col-nav-main>
    <!-- 顶部返回按钮 -->
    <div class="back-link-box" @click="goBack">
      <span class="back-link-btn" title="返回">
        <i class="bi bi-chevron-left"></i>
      </span>
    </div>

    <div ref="navElement" class="nav-container-wrapper">
      <a  href="/rainbow/teixcalaanli"
        aria-label="彩虹部落"
        data-bs-custom-class="custom-popover"
        data-bs-placement="right"
        data-bs-trigger="hover"
        data-bs-toggle="popover"
        data-bs-content="彩虹部落">
        <div class="nav-item-default nav-teixcalaanli d-flex align-items-center justify-content-center ms-3">
          <i class="bi bi-rainbow"></i>
        </div>
      </a>

      <a href="/messages"
        aria-label="私信"
        data-bs-custom-class="custom-popover"
        data-bs-placement="right"
        data-bs-trigger="hover"
        data-bs-toggle="popover"
        data-bs-content="私信">
        <div class="nav-private nav-item-default d-flex align-items-center justify-content-center ms-3 mt-2">
          <i class="bi bi-soundwave"></i>
        </div>
      </a>

      <router-link  v-for="oasis in navOasis" :key="oasis.id"
        :to="`/${oasis.handle}`"
        active-class="oasis-active"
        :aria-label="oasis.title"
        data-bs-custom-class="custom-popover"
        data-bs-placement="right"
        data-bs-trigger="hover"
        data-bs-toggle="popover"
        :data-bs-content="oasis.title">
        <div class="nav-item-default d-flex align-items-center justify-content-center ms-3 mt-2">
          <div class="oasis-avatar-wrapper">
            <img
              class="oasis-avatar-tiny"
              :src="oasis.avatar || oasisNavStore.oasisAvatarDefault"
              :alt="oasis.title"
              @error.once="handleOasisAvatarError"
            />
          </div>
        </div>
      </router-link>
    </div>

    <!-- 底部操作与用户设置 -->
    <div class="nav-setting">
      <div class="d-flex align-items-center justify-content-center">
        <div class="nav-item-default d-flex align-items-center justify-content-center">
          <button class="rail-action" type="button" aria-label="切换部落" @click="handleOpenDirectory">
            <i class="bi bi-grid"></i>
          </button>
        </div>
      </div>

      <div class="nav-item-default nav-gear d-flex align-items-center justify-content-center ms-3">
        <AccountMenu @feedback="handleFeedbackClick" />
      </div>
    </div>

    <!-- 部落目录弹窗内聚在 MainNav 中，并通过 Teleport 渲染到 body 防止层级遮挡 -->
    <Teleport to="body">
      <OasisCommunityDirectory ref="communityDirectoryRef" />
    </Teleport>
  </col-nav-main>
</template>

<style scoped>
:global(.popover.custom-popover) {
  --bs-popover-max-width: 200px;
  --bs-popover-border-color: transparent;
  --bs-popover-body-padding-x: 1rem;
  --bs-popover-body-padding-y: 0.5rem;
  --bs-popover-font-size: 10px;
  --bs-popover-bg: #212529;
  --bs-popover-body-color: #f8f9fa;
  --bs-popover-arrow-border: #212529;
}
.rail-action {
    position: relative;
    color: #8c8e9c;
    background: transparent;
    border: none;
    transition: 180ms ease;
}

.nav-setting{
    height: 124px;
    padding-bottom: 12px;
}

.nav-item-default:hover, .oasis-active .nav-item-default {
    border-radius: 5px;
}

</style>
