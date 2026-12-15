<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, computed, watch } from 'vue';
import { Popover } from 'bootstrap';
import { useUserStore } from '../../shared/stores/user.store';

const emit = defineEmits<{
  (e: 'open-feedback'): void;
}>();

const props = withDefaults(defineProps<{
  disablePopovers?: boolean;
}>(), {
  disablePopovers: false,
});

const userStore = useUserStore();
const menuOpen = ref(false);
const navElement = ref<HTMLElement | null>(null);
const popovers: Popover[] = [];

const avatarSrc = computed(() => {
  return (userStore.identity.avatar as string) || userStore.defaultAvatarImage;
});

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = userStore.defaultAvatarImage;
  }
}

function goBack(): void {
  window.history.back();
}

function handleFeedbackClick(): void {
  menuOpen.value = false;
  emit('open-feedback');
}

function disposePopovers(): void {
  popovers.splice(0).forEach((popover) => popover.dispose());
}

function initializePopovers(): void {
  if (props.disablePopovers || !navElement.value || popovers.length > 0) {
    return;
  }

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

watch(
  () => props.disablePopovers,
  (disabled) => {
    if (disabled) {
      disposePopovers();
    } else {
      initializePopovers();
    }
  }
);

onMounted(() => {
  initializePopovers();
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


      <a href="/rainbow/teixcalaanli" aria-label="彩虹部落" data-bs-custom-class="custom-popover" data-bs-placement="right"
        data-bs-trigger="hover" data-bs-toggle="popover" data-bs-content="彩虹部落">
        <div class="nav-item-default nav-teixcalaanli d-flex align-items-center justify-content-center ms-3">
          <i class="bi bi-rainbow"></i>
        </div>
      </a>

      <router-link to="/messages" aria-label="私信"
        data-bs-custom-class="custom-popover" data-bs-placement="right" data-bs-trigger="hover"
        data-bs-toggle="popover" data-bs-content="私信"
        class="nav-private-active nav-item-default nav-item-active d-flex align-items-center justify-content-center mt-5 ms-3">
        <i class="bi bi-soundwave"></i>
      </router-link>

      <a href="/estudio/studio-dashboard" aria-label="薪动商号" data-bs-custom-class="custom-popover"
        data-bs-placement="right" data-bs-trigger="hover" data-bs-toggle="popover" data-bs-content="薪动商号">
        <div class="nav-plus-studio nav-item-default d-flex align-items-center justify-content-center mt-5 ms-3">
          <i class="bi bi-flower1"></i>
        </div>
      </a>

      <a href="/epod/pod-packages-order" aria-label="个人中心" data-bs-custom-class="custom-popover"
        data-bs-placement="right" data-bs-trigger="hover" data-bs-toggle="popover" data-bs-content="个人中心">
        <div class="nav-plus-pod nav-item-default d-flex align-items-center justify-content-center mt-5 ms-3">
          <i class="blv bii-personnal"></i>
        </div>
      </a>

      <a href="/mall/gig-economy" aria-label="心选商店" data-bs-custom-class="custom-popover"
        data-bs-placement="right" data-bs-trigger="hover" data-bs-toggle="popover" data-bs-content="心选商店">
        <div class="nav-plus-13—street nav-item-default d-flex align-items-center justify-content-center mt-5 ms-3">
          <i class="bi bi-bag-heart"></i>
        </div>
      </a>

      <a href="/affiliate/dashboard" aria-label="带货中心" data-bs-custom-class="custom-popover"
        data-bs-placement="right" data-bs-trigger="hover" data-bs-toggle="popover" data-bs-content="带货中心">
        <div class="nav-affiliate nav-item-default d-flex align-items-center justify-content-center mt-5 ms-3">
          <i class="bi bi-megaphone"></i>
        </div>
      </a>

      <a href="/rainbow/discovery-oasis" aria-label="发现" data-bs-custom-class="custom-popover"
        data-bs-placement="right" data-bs-trigger="hover" data-bs-toggle="popover" data-bs-content="发现">
        <div class="nav-discovery nav-item-default d-flex align-items-center justify-content-center mt-5 ms-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12.0093 1.875C10.0067 1.875 8.04918 2.46882 6.38413 3.58137C4.71909 4.69392 3.42134 6.27523 2.655 8.12533C1.88866 9.97543 1.68816 12.0112 2.07883 13.9753C2.46951 15.9393 3.43382 17.7435 4.84983 19.1595C6.26583 20.5755 8.06993 21.5398 10.034 21.9305C11.998 22.3211 14.0338 22.1206 15.884 21.3543C17.7341 20.5879 19.3154 19.2902 20.4279 17.6251C21.5405 15.9601 22.1343 14.0025 22.1343 12C22.1318 9.31544 21.0643 6.74155 19.166 4.84329C17.2677 2.94502 14.6938 1.87748 12.0093 1.875ZM12.0093 19.875C10.4518 19.875 8.9292 19.4131 7.63417 18.5478C6.33913 17.6825 5.32977 16.4526 4.73373 15.0136C4.13769 13.5747 3.98174 11.9913 4.2856 10.4637C4.58946 8.93606 5.33948 7.53287 6.44082 6.43153C7.54215 5.3302 8.94534 4.58017 10.4729 4.27632C12.0005 3.97246 13.5839 4.12841 15.0229 4.72445C16.4619 5.32049 17.6918 6.32985 18.5571 7.62488C19.4224 8.91992 19.8843 10.4425 19.8843 12C19.8818 14.0878 19.0513 16.0894 17.575 17.5657C16.0987 19.042 14.0971 19.8725 12.0093 19.875ZM15.2905 7.24688L10.003 9.36563C9.86002 9.42022 9.73015 9.50439 9.62191 9.61263C9.51367 9.72087 9.4295 9.85074 9.37491 9.99375L7.25616 15.2906C7.17432 15.4951 7.15429 15.719 7.19854 15.9348C7.24279 16.1505 7.34938 16.3485 7.5051 16.5042C7.66081 16.6599 7.8588 16.7665 8.07453 16.8107C8.29025 16.855 8.51421 16.835 8.71866 16.7531L14.0155 14.6344C14.1585 14.5798 14.2884 14.4956 14.3967 14.3874C14.5049 14.2791 14.5891 14.1493 14.6437 14.0062L16.753 8.70938C16.8349 8.50493 16.8549 8.28097 16.8106 8.06524C16.7664 7.84952 16.6598 7.65153 16.5041 7.49582C16.3484 7.3401 16.1504 7.23351 15.9347 7.18926C15.7189 7.14501 15.495 7.16504 15.2905 7.24688ZM12.7312 12.7219L10.3124 13.6969L11.2874 11.2781L13.6968 10.3125L12.7312 12.7219Z" fill="#2AC230"/>
          </svg>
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
            <img :src="avatarSrc" alt="avatar"  @error.once="handleAvatarError"/>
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
</style>
