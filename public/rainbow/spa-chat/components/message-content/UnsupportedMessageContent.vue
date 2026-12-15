<script setup lang="ts">
import type { PrivateChatMessageContent } from './message-content.types';

defineProps<{
  content: PrivateChatMessageContent;
}>();
</script>

<template>
  <p class="text-message">无法显示此消息。</p>
</template>
