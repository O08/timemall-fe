<script setup lang="ts">
import { computed, type CSSProperties } from 'vue';
import { useUserStore } from '../stores/user.store';

withDefaults(
  defineProps<{
    /** 可选覆盖菜单定位样式 */
    menuStyle?: CSSProperties;
  }>(),
  {
    menuStyle: () => ({
      position: 'fixed',
      top: 'auto',
      right: 'auto',
      left: '86px',
      bottom: '18px',
      zIndex: 2000
    })
  }
);

const emit = defineEmits<{
  (e: 'feedback'): void;
}>();

const userStore = useUserStore();

const avatarSrc = computed(() => {
  return (userStore.identity.avatar as string) || userStore.defaultAvatarImage;
});

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = userStore.defaultAvatarImage;
  }
}
</script>

<template>
  <div class="btn-group dropup">
    <button type="button" class="btn btn-secondary dropdown-toggle button_user_vue brand-avatar" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false">
      <img :src="avatarSrc" alt="avatar" @error.once="handleAvatarError" />
    </button>

    <ul class="dropdown-menu dropdown-dark" :style="menuStyle">
      <li>
        <a href="/estudio/studio-setting-profile" class="text-decoration-none">
          <span class="dropdown-item">
            <i class="bi bi-person-vcard me-1"></i> 品牌形象
          </span>
        </a>
      </li>

      <li>
        <button class="dropdown-item" type="button" @click="userStore.logout()">
          <i class="bi bi-box-arrow-right me-1"></i> 退出登录
        </button>
      </li>

      <li>
        <a href="/mall/delete-account" class="text-decoration-none">
          <span class="dropdown-item">
            <i class="bi bi-trash3 me-1"></i> 删除账号
          </span>
        </a>
      </li>

      <li>
        <button class="dropdown-item" type="button" @click="emit('feedback')">
          <i class="bi bi-flag me-1"></i> 问题反馈
        </button>
      </li>
    </ul>
  </div>
</template>
<style scoped lang="scss">
.dropup .dropdown-toggle:after{
    content: none;
}
</style>
