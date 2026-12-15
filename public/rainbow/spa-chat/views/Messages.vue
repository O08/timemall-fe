<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import PrivateChatPanel from '../components/PrivateChatPanel.vue';
import RoomMsgHeader from '../components/RoomMsgHeader.vue';
import ContactProfileErrorState from '../components/conversation-states/ContactProfileErrorState.vue';
import ContactProfileNotFoundState from '../components/conversation-states/ContactProfileNotFoundState.vue';
import NoConversationSelectedState from '../components/conversation-states/NoConversationSelectedState.vue';
import ContactProfileLoadingState from '../components/conversation-states/ContactProfileLoadingState.vue';
import { useMessagesActions } from '../composables/useMessagesActions';
import { useMessagesConversation, type MessagesChatPanelHandle } from '../composables/useMessagesConversation';

defineOptions({ name: 'MessagesView' });

interface RoomMsgHeaderHandle {
  closeClearConfirmation(): void;
}

const emit = defineEmits<{
  (event: 'open-mobile-nav'): void;
}>();
const router = useRouter();
const chatPanel = ref<MessagesChatPanelHandle | null>(null);
const roomMsgHeader = ref<RoomMsgHeaderHandle | null>(null);
const conversation = useMessagesConversation(chatPanel);
const {
  currentFriendId,
  currentUserId,
  friendProfile,
  isLoadingProfile,
  profileError,
  profileNotFound,
  friendDisplayName,
  markMessagesAsRead,
  loadFriendProfile,
} = conversation;
const {
  isClearingConversation,
  clearConversation,
} = useMessagesActions({
  currentFriendId,
  refreshFriendList: conversation.refreshFriendList,
  closeClearConfirmation: () => roomMsgHeader.value?.closeClearConfirmation(),
});

const inviteBrandId = computed(() => friendProfile.value?.brandId || '');

function retryCurrentProfile(): void {
  void loadFriendProfile(currentFriendId.value);
}

function returnToMessagesList(): void {
  void router.replace('/messages');
}

function handleMessageSent(): void {
  void markMessagesAsRead(currentFriendId.value);
}
</script>

<template>
  <section class="messages-page" :class="{ 'messages-page--active-chat': currentFriendId }">
    <RoomMsgHeader
      v-show="currentFriendId && !profileNotFound"
      ref="roomMsgHeader"
      :friend-id="currentFriendId"
      :friend-name="friendDisplayName"
      :brand-id="inviteBrandId"
      :is-loading-profile="isLoadingProfile"
      :show-actions="!!friendProfile"
      :is-clearing-conversation="isClearingConversation"
      @open-mobile-nav="emit('open-mobile-nav')"
      @clear-conversation="clearConversation" />

    <NoConversationSelectedState v-if="!currentFriendId" />

    <ContactProfileNotFoundState v-else-if="profileNotFound"  @back-to-list="returnToMessagesList" />

    <ContactProfileErrorState  v-else-if="profileError"  :error-message="profileError" @retry="retryCurrentProfile" />

    <ContactProfileLoadingState v-else-if="!friendProfile" />

    <KeepAlive  :max="20">
      <PrivateChatPanel
        v-if="currentFriendId && friendProfile && !profileError && !profileNotFound"
        ref="chatPanel"
        :key="currentFriendId"
        :friend-id="currentFriendId"
        :friend-name="friendDisplayName"
        :current-user-id="currentUserId"
        @message-sent="handleMessageSent"
      />
    </KeepAlive>

  </section>
</template>

<style lang="scss">
@import '../../../common/stylesheets/millstone-chat-compoent.scss';

.messages-page .private-chat-panel {
  display: flex;
  height: 100%;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.messages-page .room-msg-container {
  height: auto;
  min-height: 0;
  flex: 1;
  overflow: auto;
}

.messages-page {
  display: flex;
  width: 100%;
  height: calc(100% - 60px);
  min-height: 0;
  flex-direction: column;
  background-color: #1a1a1a;
  color: #dbdee1;
}

.room-header-contact {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: 0;
}

.room-msg-header.page-header {
  display: flex;
  gap: 14px;
  padding-inline: 1rem;
  border-bottom-color: rgb(255 255 255 / 7%);
  background: transparent;
  box-shadow: 0 4px 14px rgb(0 0 0 / 14%);
}

.room-msg-header .page-header-menu {
  width: 36px;
  height: 36px;
  flex-basis: 36px;
  border-color: transparent;
  border-radius: 9px;
  background: transparent;
  font-size: 19px;
}

.room-msg-header .page-header-menu:hover,
.room-msg-header .page-header-menu:focus-visible {
  transform: none;
  border-color: transparent;
  background: transparent;
  color: #fff;
}

.room-header-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
}

.room-header-copy .page-header-title {
  color: #f2f3f5;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 1.3;
}

.room-header-tools {
  position: relative;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 10px;
}

.room-header-action {
  display: inline-flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: #c5c8d0;
  font-size: 18px;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.room-header-action:hover,
.room-header-action:focus-visible,
.room-header-more-trigger[aria-expanded='true'] {
  border-color: transparent;
  background-color: transparent;
  color: #fff;
}

.room-header-action:focus-visible,
.room-header-menu-item:focus-visible {
  outline: 2px solid #5865f2;
  outline-offset: 2px;
}

.room-header-overflow {
  position: relative;
}

.room-header-actions-menu {
  position: absolute;
  z-index: 20;
  top: calc(100% + 8px);
  right: 0;
  display: flex;
  width: max-content;
  min-width: 196px;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 12px;
  background: #23252b;
  box-shadow: 0 12px 32px rgb(0 0 0 / 40%);
}

.room-header-menu-item {
  display: flex;
  min-height: 38px;
  align-items: center;
  gap: 10px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #dbdee1;
  font-size: 13px;
  text-align: left;
  white-space: nowrap;
}

.room-header-menu-item:hover,
.room-header-menu-item:focus-visible {
  background: rgb(255 255 255 / 7%);
}

.room-header-menu-item--danger {
  color: #ff8585;
}

.room-header-menu-item--danger:hover,
.room-header-menu-item--danger:focus-visible {
  background: rgb(248 113 113 / 12%);
  color: #ff9a9a;
}

@media (max-width: 480px) {
  .room-msg-header.page-header {
    gap: 10px;
    padding-inline: 0;
  }

  .room-header-contact {
    gap: 0;
  }

  .room-header-tools {
    gap: 8px;
  }
}

@media (min-width: 577px){
  .room-msg-header.page-header {
    padding-inline: 2rem;
  }
}

@media (min-width: 768px) {
  .messages-page {
    height: 100%;
  }
}

@media (max-width: 767.98px) {
  .messages-page {
    height: calc(100% - 60px);
  }

  .messages-page--active-chat {
    height: 100%;
  }

}
</style>