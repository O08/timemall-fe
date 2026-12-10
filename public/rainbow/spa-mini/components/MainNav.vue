<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, computed, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { Popover } from 'bootstrap';
import { useUserStore } from '../../shared/stores/user.store';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';

const emit = defineEmits<{
  (e: 'open-feedback'): void;
}>();

const route = useRoute();
const userStore = useUserStore();
const oasisNavStore = useOasisNavStore();

const menuOpen = ref(false);
const navElement = ref<HTMLElement | null>(null);
let popovers: Popover[] = [];

const currentHandle = computed(() => (route.params.oasisHandle as string) || '');

const avatarSrc = computed(() => {
  return (userStore.identity.avatar as string) || userStore.defaultAvatarImage;
});

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = userStore.defaultAvatarImage;
  }
}

function handleOasisAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = oasisNavStore.oasisAvatarDefault;
  }
}

function goBack(): void {
  window.history.back();
}

function handleFeedbackClick(): void {
  menuOpen.value = false;
  emit('open-feedback');
}

function initPopovers(): void {
  disposePopovers();
  const navLinks = navElement.value?.querySelectorAll<HTMLElement>('[data-bs-toggle="popover"]');
  navLinks?.forEach((element) => {
    popovers.push(new Popover(element, {
      container: 'body',
      content: element.dataset.bsContent || '',
      customClass: 'custom-popover',
      placement: 'right',
      trigger: 'hover'
    }));
  });
}

function disposePopovers(): void {
  popovers.forEach((popover) => popover.dispose());
  popovers = [];
}

onMounted(async () => {
  if (oasisNavStore.joinedOases.length === 0) {
    await oasisNavStore.loadJoinedOases();
  }
  await nextTick();
  initPopovers();
});


onBeforeUnmount(() => {
  disposePopovers();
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
      <a href="/rainbow/teixcalaanli" aria-label="彩虹部落"
        data-bs-custom-class="custom-popover" data-bs-placement="right" data-bs-trigger="hover"
        data-bs-toggle="popover" data-bs-content="彩虹部落">
        <div class="nav-item-default nav-teixcalaanli d-flex align-items-center justify-content-center ms-3">
          <i class="bi bi-rainbow"></i>
        </div>
      </a>

      <a href="/messages" aria-label="私信" data-bs-custom-class="custom-popover" data-bs-placement="right"
        data-bs-trigger="hover" data-bs-toggle="popover" data-bs-content="私信">
        <div class="nav-private nav-item-default d-flex align-items-center justify-content-center ms-3 mt-2">
          <i class="bi bi-soundwave"></i>
        </div>
      </a>

      <!-- 动态循环已加入的频道列表 -->
      <a  v-for="oasis in oasisNavStore.joinedOases" :key="oasis.id" :href="'/' + oasis.handle" :aria-label="oasis.title" :data-bs-content="oasis.title" data-bs-custom-class="custom-popover"  data-bs-placement="right" data-bs-trigger="hover" data-bs-toggle="popover">
        <div class="nav-item-default d-flex align-items-center justify-content-center ms-3 mt-2"
          :class="{ active: oasis.handle === currentHandle }">
          <div class="oasis-avatar-wrapper">
            <img class="oasis-avatar-tiny" :src="oasis.avatar || oasisNavStore.oasisAvatarDefault" :alt="oasis.title" @error.once="handleOasisAvatarError"/>
          </div>
        </div>
    </a>
    </div>

    <!-- 底部用户头像与设置菜单 -->
    <div class="nav-setting">
      <div class="nav-item-default nav-gear d-flex align-items-center justify-content-center ms-3">
        <div class="btn-group">
          <button type="button" class="btn btn-secondary dropdown-toggle button_user_vue brand-avatar"
            :class="{ show: menuOpen }"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen">
            <img :src="avatarSrc" alt="avatar" @error.once="handleAvatarError" />
          </button>

          <ul class="dropdown-menu dropdown-menu-end dropdown-dark ms-5"
            :class="{ show: menuOpen }" style="position: fixed; left: 32px; bottom: 24px; z-index: 2000">
            <li>
              <a href="/estudio/studio-setting-profile">
                <button class="dropdown-item" type="button">
                  <i class="bi bi-person-vcard me-1"></i> 品牌形象
                </button>
              </a>
            </li>
            <li>
              <button class="dropdown-item" type="button" @click="userStore.logout()">
                <i class="bi bi-box-arrow-right me-1"></i> 退出登录
              </button>
            </li>
            <li>
              <a href="/mall/delete-account">
                <button class="dropdown-item" type="button">
                  <i class="bi bi-trash3 me-1"></i> 删除账号
                </button>
              </a>
            </li>
            <li>
              <button class="dropdown-item" type="button" @click="handleFeedbackClick">
                <i class="bi bi-flag me-1"></i> 问题反馈
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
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
.nav-item-default:hover,.nav-item-default.active{
    border-radius: 5px;
}

.oasis-avatar-tiny.active,.nav-item-default.active .oasis-avatar-tiny{
    border-radius: 2px;
}
.oasis-avatar-tiny:hover{
    border-radius: 2px;
}
</style>
