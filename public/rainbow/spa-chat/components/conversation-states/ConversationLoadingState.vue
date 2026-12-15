<script setup lang="ts">
withDefaults(defineProps<{
  label?: string;
}>(), {
  label: '正在加载消息',
});
</script>

<template>
  <div class="conversation-loading" role="status" :aria-label="label">
    <span class="spinner-border" aria-hidden="true"></span>
    <span>{{ label }}</span>
  </div>
</template>

<style scoped lang="scss">
.conversation-loading {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #858b98;
  font-size: 12px;
}

.conversation-loading :deep(.spinner-border) {
  width: 20px;
  height: 20px;
  border-width: 2px;
  color: #9c8cff;
}
</style>
