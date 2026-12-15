<script setup lang="ts">
import { computed, type Component } from 'vue';
import type { PrivateMessageRecord } from '../../shared/types/user.types';
import AttachmentMessageContent from './message-content/AttachmentMessageContent.vue';
import ImageMessageContent from './message-content/ImageMessageContent.vue';
import TextMessageContent from './message-content/TextMessageContent.vue';
import UnsupportedMessageContent from './message-content/UnsupportedMessageContent.vue';
import type { PrivateChatMessageContent } from './message-content/message-content.types';
import PrivateChatMessageActions from './PrivateChatMessageActions.vue';
import { renderDateInChina } from '../../shared/utils/common.util';


interface MessageRendererDefinition {
  component: Component;
  supports?: (content: PrivateChatMessageContent) => boolean;
}

const messageRendererRegistry: Record<string, MessageRendererDefinition> = {
  text: { component: TextMessageContent },
  image: {
    component: ImageMessageContent,
    supports: (content) => Boolean(content.uri)
  },
  attachment: {
    component: AttachmentMessageContent,
    supports: (content) => Boolean(content.uri)
  }
};

const props = defineProps<{
  record: PrivateMessageRecord;
  currentUserId: string;
  defaultAvatar: string;
}>();

const emit = defineEmits<{
  (event: 'recall', messageId: string): void;
}>();

const avatarUri = computed(
  () => props.record.authorIcon || props.defaultAvatar
);

function parseContent(raw: string): PrivateChatMessageContent {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as PrivateChatMessageContent;
    }
  } catch {
    return { content: raw };
  }
  return { content: raw };
}

const content = computed(() => parseContent(props.record.msg));
const messageRenderer = computed<Component>(() => {
  const definition = messageRendererRegistry[props.record.msgType];
  if (!definition || (definition.supports && !definition.supports(content.value))) {
    return UnsupportedMessageContent;
  }
  return definition.component;
});

function recordTime(): string {
  return renderDateInChina(props.record.createAt);
}

function handleAvatarError(event: Event): void {
  const image = event.currentTarget;
  if (image instanceof HTMLImageElement) {
    image.src = props.defaultAvatar;
  }
}
</script>

<template>
  <div class="event-date">
    <section class="event-wrapper new-order">
      <label>
        <span class="event-icon new-order">
          <img :src="avatarUri" :alt="record.author" @error.once="handleAvatarError"/>
        </span>
        <span class="event-header-base border-0">
          <span class="msg-heading">
            <span class="event-title">{{ record.author }}</span>
            <time class="simple-time">{{ recordTime() }}</time>
          </span>
        </span>
      </label>

      <div class="event-msg-content">
        <component :is="messageRenderer" :content="content" />
      </div>
      <PrivateChatMessageActions
        :record="record"
        :current-user-id="currentUserId"
        @recall="emit('recall', $event)"/>
    </section>
  </div>
</template>

<style scoped>
.event-wrapper {
  position: relative;
}

.event-wrapper:hover :deep(.message-actions),
.event-wrapper:focus-within :deep(.message-actions) {
  opacity: 1;
}
.msg-heading{
   display: inline-flex;
   flex-direction: row;
   gap: .5rem;
   align-items: center;
}
@media (max-width: 576px) {
 .msg-heading{
   display: inline-flex;
   flex-direction: column;
   gap: 0rem;
   align-items: baseline;
  }
}
</style>
