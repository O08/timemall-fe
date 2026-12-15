<script setup lang="ts">
defineProps<{
  errorMessage: string;
}>();

const emit = defineEmits<{
  (event: 'retry'): void;
}>();
</script>

<template>
  <div class="profile-error-state" role="alert">
    <div class="profile-error-card">
      <div class="error-icon-badge" aria-hidden="true">
        <i class="bi bi-wifi-off"></i>
      </div>
      <h3 class="error-title">联系人资料加载失败</h3>
      <p class="error-desc">{{ errorMessage || '网络连接异常，暂时无法获取对方信息' }}</p>
      <button type="button" class="btn-retry" @click="emit('retry')">
        <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
        <span>重新加载</span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.profile-error-state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 24px;
  min-height: 0;
}

.profile-error-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 340px;
  padding: 28px 24px;
  border-radius: 12px;
  text-align: center;
}

.error-icon-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 16px;
  border-radius: 50%;
  background-color: #232323;
  color: #f23f43;
  font-size: 22px;
}

.error-title {
  margin: 0 0 8px;
  color: #f2f3f5;
  font-size: 16px;
  font-weight: 600;
}

.error-desc {
  margin: 0 0 20px;
  color: #949ba4;
  font-size: 13px;
  line-height: 1.5;
  word-break: break-word;
}

.btn-retry {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 20px;
  border: 0;
  border-radius: 6px;
  background-color: #5865f2;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.1s ease;

  &:hover {
    background-color: #4752c4;
  }

  &:active {
    transform: scale(0.98);
  }
}
</style>
