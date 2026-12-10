<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { Modal } from 'bootstrap';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';
import { vThrottleClick } from '../../shared/directives/throttleClick';
import { oasisApi } from '../../shared/api/oasis.api';



export interface MiniAppItem {
  appId: string;
  appName: string;
  appDesc: string;
  appCover?: string;
  appLogo?: string;
  [key: string]: unknown;
}

const oasisNavStore = useOasisNavStore();

const appLibrary = ref<MiniAppItem[]>([]);
const isLoading = ref(false);
const installingId = ref<string  | null>(null);
const errorMessage = ref('');
const successTip = ref('');

const toastVisible = ref(false);
let toastTimer: ReturnType<typeof setTimeout> | null = null;

function showSuccessToast(msg: string): void {
  successTip.value = msg;
  toastVisible.value = true;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastVisible.value = false;
  }, 4000);
}

const errorModalRef = ref<HTMLElement | null>(null);
let errorModalInstance: Modal | null = null;

const oasisId = computed(() => {
  return   oasisNavStore.oasisInfo?.id || '';
});


function showErrorModal(msg: string): void {
  errorMessage.value = msg;
  if (!errorModalInstance && errorModalRef.value) {
    errorModalInstance = new Modal(errorModalRef.value);
  }
  errorModalInstance?.show();
}

// 获取应用中心列表
async function findAppList(): Promise<void> {
  isLoading.value = true;
  oasisApi.getOasisAppList().then((response) => {
    if (response.data?.code === 200) {
      appLibrary.value = response.data.app || [];
    } else {
      console.error('获取应用列表失败:', response.data?.message || '未知错误');
    }
  }).catch((err) => {
    console.error('获取应用列表失败:', err);
  }).finally(() => {
    isLoading.value = false;
  });
}

// 获取 / 安装应用
async function handleInstallApp(app: MiniAppItem): Promise<void> {
  const targetAppId = app.appId;
  if (!targetAppId || installingId.value !== null || !oasisId.value) return;

  installingId.value = targetAppId;
  successTip.value = '';

  oasisApi.installOasisApp(oasisId.value, targetAppId).then((response) => {
    const resData = response.data;
    if (resData?.code === 200) {
      showSuccessToast('添加频道成功！');
      return;
    }

    if (resData?.code === 40007) {
      showErrorModal('源能余额不足，安装失败，每次安装需扣除 1 源能，安装前请确保源能余额充足。');
      return;
    }

    showErrorModal(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${resData?.message || '未知错误'}`);
  }).catch((error: any) => {
    showErrorModal(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${error?.message || error}`);
  }).finally(() => {
    installingId.value = null;
  });
}

onMounted(() => {
  findAppList();
});

onBeforeUnmount(() => {
  errorModalInstance?.dispose();
  errorModalInstance = null;
});
</script>
<template>
  <div class="app-main-container">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div class="d-flex align-items-center text-white-50 gap-2">
        <i class="bi bi-bell me-1"></i>
        <span class="small">特别提示：每次安装需要扣除 1 点源能</span>
      </div>
    </div>

    <!-- 应用卡片网格 -->
    <div  class="row g-3 g-md-4">
      <div v-for="app in appLibrary" :key="app.appId" class="col-12 col-sm-6 col-lg-4 col-xl-3">
        <div class="app-card h-100 d-flex flex-column justify-content-between bg-dark">
          <!-- 封面图 -->
          <div class="app-card-top overflow-hidden">
            <img  class="app-card-cover object-fit-cover" :src="app.appCover" :alt="app.appName"/>
          </div>

          <!-- 底部信息与获取按钮 -->
          <div class="app-card-bottom">
            <div class="app-info pe-2">
              <div class="app-info-icon me-2 flex-shrink-0">
                <img :src="app.appLogo" :alt="app.appName"/>
              </div>
              <div class="overflow-hidden">
                <div class="app-info-name text-white text-truncate">{{ app.appName }}</div>
                <div class="app-info-desc text-truncate" :title="app.appDesc">
                  {{ app.appDesc }}
                </div>
              </div>
            </div>

            <button type="button" class="app-option border-0" :disabled="installingId === app.appId" v-throttle-click="() => handleInstallApp(app)">
              <span v-if="installingId === app.appId">安装中</span>
              <span v-else>获取</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 异常提示弹窗 -->
    <div id="errorModal" ref="errorModalRef" class="modal fade" tabindex="-1" aria-labelledby="errorModalLabel" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered justify-content-center">
        <div class="modal-content p-1">
          <div class="modal-header pb-0 justify-content-end">
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body text-center pt-0">
            <div class="text-danger mb-2">
              <i class="bi bi-exclamation-circle"></i>
            </div>
            <h5 id="errorModalLabel" class="text-white mb-3">识别到异常</h5>
            <p class="mb-4">{{ errorMessage }}</p>
            <div class="gap-3">
              <a href="/estudio/studio-shop" class="btn btn-primary modal-btn-ui px-3 me-3">商城充值</a>
              <a href="/mall/contact-us"  class="btn btn-dark modal-btn-ui">寻求支持</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="gallery-toast" :class="{ show: toastVisible }" role="status" aria-live="polite">
    <i class="bi bi-check-circle-fill text-success me-2"></i>
    <span>{{ successTip }}</span>
  </div>
</template>
<style scoped lang="scss">
.app-main-container {
  padding: 24px;
}

.app-card {
  border-radius: 5px;
  box-shadow: 0 0 10px grey;
  transition: box-shadow 0.2s ease;

  &:hover {
    box-shadow: 0 0 10px whitesmoke;
  }
}

.app-card-top {
  width: 100%;
  aspect-ratio: 3/2;
}

.app-card-cover {
  width: 100%;
  aspect-ratio: 3/2;
  border-top-left-radius: 5px;
  border-top-right-radius: 5px;
}

.app-card-bottom {
  display: flex;
  align-items: center;
  padding: 10px;
}

.app-info {
  display: flex;
  align-items: center;
  width: 75%;
}

.app-info-name {
  font-size: 12px;
}

.app-info-desc {
  color: #87888c;
  font-size: 10px;
}

.app-info-icon{
    background-color: #141414;
    width: 32px;
    aspect-ratio: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 5px;
}

.app-option {
  font-size: 12px;
  font-weight: bold;
  width: 25%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #3d3d3d;
  border-radius: 16px;
  padding: 2px;
  color: #1871ac;
  cursor: pointer;

  &:hover:not(:disabled) {
    background-color: #2e2e2e;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.mini-info-desc {
  font-size: 12px;
  line-height: 20px;
  opacity: 1;
  color: #87888c;
  font-weight: 400;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  word-break: break-all;
  margin-bottom: 8px;
}

.gallery-toast {
  position: fixed;
  z-index: 1080;
  right: 28px;
  bottom: 28px;
  display: inline-flex;
  align-items: center;
  padding: 10px 18px;
  border: 1px solid #3a3b3f;
  border-radius: 10px;
  background: rgba(41, 42, 45, 0.96);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  color: #e3e3e5;
  font-size: 13px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translateY(10px);
  transition: opacity 0.22s ease, transform 0.22s ease;

  &.show {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0);
  }

  .toast-link {
    color: #9e92d6;
    text-decoration: none;
    font-weight: 500;

    &:hover {
      color: #bdb3eb;
      text-decoration: underline;
    }
  }
}


#errorModal {
  .modal-header {
    border-bottom: none;
  }

  .btn-close {
    color: #fff;
    box-shadow: none;
    --bs-btn-close-bg: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20fill%3D%22%23fff%22%20class%3D%22bi%20bi-x-circle%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20d%3D%22M8%2015A7%207%200%201%201%208%201a7%207%200%200%201%200%2014m0%201A8%208%200%201%200%208%200a8%208%200%200%200%200%2016%22%2F%3E%3Cpath%20d%3D%22M4.646%204.646a.5.5%200%200%201%20.708%200L8%207.293l2.646-2.647a.5.5%200%200%201%20.708.708L8.707%208l2.647%202.646a.5.5%200%200%201-.708.708L8%208.707l-2.646%202.647a.5.5%200%200%201-.708-.708L7.293%208%204.646%205.354a.5.5%200%200%201%200-.708%22%2F%3E%3C%2Fsvg%3E");
    background-color: #343434;
    border: none;
    border-radius: 50%;
    outline: none;
    width: 32px;
    height: 32px;
    padding: 0;
  }

  .modal-content {
    color: #87888c;
    word-spacing: 0.5px;
    background-color: #1a1a1a;
    border-radius: 10px;
    box-shadow: 0 0 10px #6d757a;
    max-width: 28rem;
    font-size: 14px;
  }

  .bi-exclamation-circle {
    font-size: 72px;
    padding-top: 16px;
  }

  @media (max-width: 48rem) {
    .modal-content {
      max-width: 18rem;
    }
  }
}

.border-danger {
  --bs-border-opacity: 1;
  border-color: rgba(var(--bs-danger-rgb), var(--bs-border-opacity)) !important;
}

@media (max-width: 767px) {
  .app-main-container {
    padding-left: 12px;
    padding-right: 12px;
  }
}
@media (max-width: 576px) {
  .gallery-toast {
    right: 16px;
    left: 16px;
    bottom: 16px;
    white-space: normal;
  }
}

</style>

