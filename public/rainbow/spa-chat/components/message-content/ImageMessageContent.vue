<script setup lang="ts">
import type { PrivateChatMessageContent } from './message-content.types';

defineProps<{
  content: PrivateChatMessageContent;
}>();
</script>

<template>
  <a :href="`/mall/preview?uri=${encodeURIComponent(content.uri || '')}`" target="_blank" rel="noopener noreferrer">
    <img :src="content.uri" class="img-message" :alt="content.fileName || '聊天图片'"/>
  </a>
  <p>
    <a class="download" target="_blank" rel="noopener" :href="`${content.uri}?download=true`" aria-label="下载图片">
      <i class="bi bi-cloud-arrow-down"></i>
    </a>
  </p>
</template>
