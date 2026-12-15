<script setup lang="ts">
import type { PrivateChatMessageContent } from './message-content.types';

defineProps<{
  content: PrivateChatMessageContent;
}>();
</script>

<template>
  <p class="text-preline text-message">{{ content.content || '' }}</p>
</template>
