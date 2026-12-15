<script setup lang="ts">
import { nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue';
import { privateMessageApi } from '../api/private-message.api';
import type { PrivateMessageRecord } from '../../shared/types/user.types';

import { useAlert } from '../../shared/composables/useAlert';
import { useStemChat } from '../../shared/composables/useStemChat';
import PrivateChatMessage from './PrivateChatMessage.vue';
import PrivateChatComposer from './PrivateChatComposer.vue';
import ConversationLoadingState from './conversation-states/ConversationLoadingState.vue';
import NoMessageHistoryState from './conversation-states/NoMessageHistoryState.vue';


const props = defineProps<{
  friendId: string;
  friendName: string;
  currentUserId: string;
}>();

const emit = defineEmits<{
  (event: 'message-sent'): void;
}>();

defineOptions({ name: 'PrivateChatPanel' });

const defaultAvatar = new URL('../../../common/icon/panda-kawaii.svg', import.meta.url).href;
const { showAlert } = useAlert();
const messageContainer = ref<HTMLElement | null>(null);

const {
  messages: records,
  currentPage,
  totalPages,
  isInitialLoading,
  isLoadingOlder,
  isSending,
  isUploadingAttachment,
  initialize,
  fetchLatest,
  loadOlder,
  sendText,
  sendImage,
  sendAttachment: sendChatAttachment,
  removeMessage,
  validateImageFile,
  validateImageDimensions,
  validateAttachmentFile
} = useStemChat<PrivateMessageRecord>({
  channel: props.friendId,
  api: privateMessageApi,
  onMessageSent: () => emit('message-sent')
});

let active = true;
let hasActivatedBefore = false;
let hasLoadedInitialMessages = false;

let isAutoScrolling = false;
let lastScrollTop = 0;
let isInitializing = true;

function setScrollTopSync(targetTop: number): void {
  const element = messageContainer.value;
  if (!element) return;
  isAutoScrolling = true;
  element.scrollTop = targetTop;
  lastScrollTop = element.scrollTop;
  requestAnimationFrame(() => {
    isAutoScrolling = false;
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}


async function loadInitialMessages(): Promise<void> {
  isInitializing = true;
  try {
    await initialize();
    hasLoadedInitialMessages = true;
    await scrollToBottom();
  } catch (error) {
    console.error('获取私信记录失败:', error);
    await showAlert(`消息列表加载失败：${getErrorMessage(error)}`);
  } finally {
    hasLoadedInitialMessages = true;
    // 延迟 200ms 放开滚动监听，彻底避开初始化滚底引发的异步 scroll 事件
    window.setTimeout(() => {
      isInitializing = false;
    }, 200);
  }
}


async function fetchIncrementMessages(): Promise<void> {
  if (!active || !props.friendId) {
    return;
  }

  try {
    await fetchLatest();
  } catch (error) {
    console.error('获取新私信失败:', error);
  }
}

onActivated(() => {
  active = true;
  if (hasActivatedBefore && hasLoadedInitialMessages) {
    // 切回瞬间同步恢复离开前的位置
    const targetTop = lastScrollTop;
    setScrollTopSync(targetTop);

    const element = messageContainer.value;
    const wasAtBottom = element
      ? element.scrollHeight - targetTop - element.clientHeight < 80
      : true;

    void fetchIncrementMessages().then(() => {
      if (wasAtBottom) {
        void scrollToBottom();
      }
    });

  }
  hasActivatedBefore = true;
});

onDeactivated(() => {
  active = false;
});


async function scrollToBottom(): Promise<void> {
  await nextTick();
  if (messageContainer.value) {
    setScrollTopSync(messageContainer.value.scrollHeight);
  }
}

async function loadOlderMessages(): Promise<void> {
  const element = messageContainer.value;
  if (!element || isLoadingOlder.value || currentPage.value >= totalPages.value) {
    return;
  }

  const previousHeight = element.scrollHeight;
  try {
    await loadOlder();
    await nextTick();
    setScrollTopSync(element.scrollHeight - previousHeight);
  } catch (error) {
    console.error('获取历史私信失败:', error);
    await showAlert(`历史消息加载失败：${getErrorMessage(error)}`);
  }
}

function handleMessageScroll(): void {

  const element = messageContainer.value;
  if (!element || isAutoScrolling) return;

  const currentTop = element.scrollTop;
  const isScrollingUp = currentTop < lastScrollTop;
  lastScrollTop = currentTop;

  // 只有用户主动向上滚动，且距离顶部小于 120px 时才加载更早的历史消息
  if (isScrollingUp && currentTop < 120) {
    void loadOlderMessages();
  }
}

async function recallMessage(messageId: string): Promise<void> {
  try {
    const { data } = await privateMessageApi.recallMessage(messageId);
    if (data.code !== 200) {
      throw new Error(data.message || '撤回消息失败');
    }
    removeMessage(messageId);
  } catch (error) {
    await showAlert(`撤回消息失败：${getErrorMessage(error)}`);
  }
}

onMounted(() => {
  void loadInitialMessages();
});

onBeforeUnmount(() => {
  active = false;
});

defineExpose({ fetchIncrementMessages });
</script>

<template>
  <div class="private-chat-panel" :aria-label="`与 ${friendName} 的私信`">
    <div
      ref="messageContainer"
      class="room-msg-container"
      :aria-busy="isInitialLoading"
      @scroll.passive="handleMessageScroll">
      <ConversationLoadingState v-if="isInitialLoading" />
      <template v-else>
        <div v-if="isLoadingOlder" class="chat-history-loading" role="status">
          <span class="spinner-border" aria-hidden="true"></span>
          <span>正在加载...</span>
        </div>

        <NoMessageHistoryState v-if="records.length === 0" />

        <PrivateChatMessage
          v-for="record in records"
          :key="record.id"
          :record="record"
          :current-user-id="currentUserId"
          :default-avatar="defaultAvatar"
          @recall="recallMessage"/>
      </template>

    </div>

    <PrivateChatComposer
      :is-sending="isSending"
      :is-uploading-attachment="isUploadingAttachment"
      :send-text="sendText"
      :send-image="sendImage"
      :send-attachment="sendChatAttachment"
      :validate-image-file="validateImageFile"
      :validate-image-dimensions="validateImageDimensions"
      :validate-attachment-file="validateAttachmentFile"
      @sent="scrollToBottom"/>
  </div>
</template>

<style scoped lang="scss">
.chat-history-loading {
  position: sticky;
  z-index: 1;
  top: 8px;
  display: flex;
  width: fit-content;
  min-height: 32px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 8px auto 0;
  padding: 0 12px;
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 999px;
  background: rgb(35 37 43 / 96%);
  box-shadow: 0 4px 14px rgb(0 0 0 / 20%);
  color: #b5bac1;
  font-size: 12px;
  line-height: 1;
}

.chat-history-loading .spinner-border {
  width: 13px;
  height: 13px;
  border-width: 1.5px;
  color: #9c8cff;
}

</style>
