<script setup lang="ts">
import ConversationLoadingState from './ConversationLoadingState.vue';
</script>

<template>
  <div class="contact-profile-loading">
    <ConversationLoadingState label="正在加载联系人" />
  </div>
</template>

<style scoped lang="scss">
.contact-profile-loading {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 100%;
}

.contact-profile-loading :deep(.conversation-loading) {
  width: 100%;
  height: 100%;
  min-height: 0;
}
</style>
