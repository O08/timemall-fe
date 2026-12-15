<script setup lang="ts">
import type { PrivateChatMessageContent } from './message-content.types';

defineProps<{
  content: PrivateChatMessageContent;
}>();
</script>

<template>
  <div class="attachment-message">
    <span>{{ content.fileName || '附件' }}</span>
    <i class="bi bi-file-earmark" aria-hidden="true"></i>
  </div>
  <p>
    <a class="download" target="_blank" rel="noopener" :download="content.fileName || true" :href="`${content.uri}?download=true`" aria-label="下载附件">
      <i class="bi bi-cloud-arrow-down"></i>
    </a>
  </p>
</template>
