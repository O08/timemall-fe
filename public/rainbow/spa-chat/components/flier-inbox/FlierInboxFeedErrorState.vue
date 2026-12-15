<script setup lang="ts">
defineProps<{
  message: string;
}>();

const emit = defineEmits<{
  (event: 'retry'): void;
}>();
</script>

<template>
  <div class="feed-state feed-state-error">
    <span>{{ message }}</span>
    <button type="button" class="btn btn-sm btn-outline-light ms-3" @click="emit('retry')">
      重新加载
    </button>
  </div>
</template>

<style scoped>
.feed-state {
  display: flex;
  min-height: 100%;
  align-items: center;
  justify-content: center;
  color: #adb5bd;
}

.feed-state-error {
  color: #ff8b8b;
}
</style>
