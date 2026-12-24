<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useOasisStore } from '../stores/oasis.store';
import { useDocumentTitle } from '../../shared/composables/useDocumentTitle';


const route = useRoute();
const oasisStore = useOasisStore();

// 防闪烁 Loading 状态与计时器
const isLoadingMiniApp = ref(false);
let loadStartTime = 0;
let antiFlickerTimer: ReturnType<typeof setTimeout> | null = null;
let minDurationTimer: ReturnType<typeof setTimeout> | null = null;

const currentChannelId = computed(() => String(route.params.chn || ''));


// 获取当前激活频道元数据
const currentChannelMeta = computed(() =>
  currentChannelId.value ? oasisStore.getChannelData(currentChannelId.value) ?? null : null
);


// 拼接微应用视图地址
const appViewUrl = computed<string>(() => {
  const meta = currentChannelMeta.value;
  if (!meta?.appViewUrl || !currentChannelId.value) {
    return '';
  }
  return `${meta.appViewUrl}${currentChannelId.value}`;
});

function clearTimers(): void {
  if (antiFlickerTimer) {
    clearTimeout(antiFlickerTimer);
    antiFlickerTimer = null;
  }
  if (minDurationTimer) {
    clearTimeout(minDurationTimer);
    minDurationTimer = null;
  }
}

// 监听微应用 URL 变化：启动 200ms 黄金防闪烁门槛
watch(
  appViewUrl,
  (newUrl) => {
    clearTimers();
    isLoadingMiniApp.value = false;

    if (newUrl) {
      antiFlickerTimer = setTimeout(() => {
        isLoadingMiniApp.value = true;
        loadStartTime = Date.now();
      }, 200);
    }
  },
  { immediate: true }
);

// 微应用加载完成回调
function handleObjectLoaded(): void {
  if (antiFlickerTimer && !isLoadingMiniApp.value) {
    clearTimeout(antiFlickerTimer);
    antiFlickerTimer = null;
    return;
  }

  const elapsedTime = Date.now() - loadStartTime;
  const minDuration = 400;

  if (elapsedTime < minDuration) {
    minDurationTimer = setTimeout(() => {
      isLoadingMiniApp.value = false;
    }, minDuration - elapsedTime);
  } else {
    isLoadingMiniApp.value = false;
  }
}

useDocumentTitle(() => currentChannelMeta.value?.channelName);

onBeforeUnmount(() => {
  clearTimers();
});
</script>

<template>
  <div class="channel-view-wrapper position-relative">
    <!-- 防闪烁加载遮罩 -->
    <Transition name="fade">
      <div v-if="isLoadingMiniApp" class="mini-app-loading-overlay">
        <div class="spinner-border" style="color: dimgray;" role="status">
          <span class="visually-hidden">加载中...</span>
        </div>
      </div>
    </Transition>

    <!-- 微应用容器 -->
    <object v-if="appViewUrl"
      :key="appViewUrl"
      :data="appViewUrl"
      type="text/html"
      class="mini-app-frame"
      @load="handleObjectLoaded">
      mini app
    </object>

    <!-- 频道未找到或初始空状态 -->
    <div v-else class="channel-empty-state">
      <div class="text-center text-secondary">
        <div class="mb-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sticky-note-off preview-icon"><path d="M15 3v5a1 1 0 0 0 1 1h5"/><path d="m2 2 20 20"/><path d="M3.586 3.586A2 2 0 0 0 3 5v14a2 2 0 0 0 2 2h14a2 2 0 0 0 1.414-.586"/><path d="M8.656 3H15a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 21 9v6.344"/></svg>
        </div>
        <span style="font-size: 13px;">资源不存在或无访问权限~</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.channel-view-wrapper {
  width: 100%;
  height: calc(100vh - 56px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

@media (min-width: 768px) {
  .channel-view-wrapper {
    height: 100vh;
  }
}

.mini-app-frame {
  width: 100%;
  height: 100%;
  border: none;
  display: block;
  overscroll-behavior: contain;
}

.mini-app-loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(21, 23, 23, 0.72);
  backdrop-filter: blur(2px);
}

.channel-empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
