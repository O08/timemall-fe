import { computed, onActivated, onBeforeUnmount, onDeactivated, ref, watch, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { privateMessageApi } from '../api/private-message.api';
import { SseEventBusScene } from '../../shared/constants/tm.constant';
import { PRIVATE_SSE_MESSAGE_EVENT, type SseMessage } from '../../shared/composables/useSse';
import { usePrivateFriendProfileStore } from '../stores/private-friend-profile.store';
import { usePrivateFriendsStore } from '../stores/private-friends.store';
import { useUserStore } from '../../shared/stores/user.store';

export interface MessagesChatPanelHandle {
  fetchIncrementMessages(): Promise<void>;
}

export function useMessagesConversation(chatPanel: Ref<MessagesChatPanelHandle | null>) {
  const route = useRoute();
  const router = useRouter();
  const userStore = useUserStore();
  const friendProfileStore = usePrivateFriendProfileStore();
  const privateFriendsStore = usePrivateFriendsStore();
  const currentFriendId = ref('');
  const currentUserId = computed(() => String(userStore.identity.userId || ''));
  const markingReadFriendIds = new Set<string>();
  const pendingReadFriendIds = new Set<string>();

  const isCurrentProfile = computed(() => friendProfileStore.friendId === currentFriendId.value);
  const friendProfile = computed(() => isCurrentProfile ? friendProfileStore.friendProfile : null );
  const isLoadingProfile = computed(() => isCurrentProfile && friendProfileStore.isLoading);
  const profileError = computed(() => isCurrentProfile ? friendProfileStore.profileError : '');
  const profileNotFound = computed(() => isCurrentProfile && friendProfileStore.profileNotFound);

  const friendInList = computed(() =>
    privateFriendsStore.friends.find((friend) => String(friend.id) === currentFriendId.value)
  );

  const friendDisplayName = computed(() => {
    if (friendInList.value?.brandMark === '2') {
      return '账号已删除';
    }
    if (friendInList.value?.title) {
      return friendInList.value.title;
    }
    if (!friendProfile.value) {
      return '';
    }
    return friendProfile.value.mark === '2'
      ? '账号已删除'
      : friendProfile.value.username || friendProfile.value.title;
  });

  function refreshFriendList(): void {
    void privateFriendsStore.loadFriends();
  }

  async function markMessagesAsRead(friendId: string, hasIncomingMessage = false): Promise<void> {
    if (!friendId) {
      return;
    }

    if (markingReadFriendIds.has(friendId)) {
      if (hasIncomingMessage) {
        pendingReadFriendIds.add(friendId);
      }
      return;
    }

    const friend = privateFriendsStore.friends.find(
      (item) => String(item.id) === friendId
    );
    if (!hasIncomingMessage && friend && !(Number(friend.unread) > 0)) {
      return;
    }

    markingReadFriendIds.add(friendId);
    try {
      const { data } = await privateMessageApi.markAllMessagesAsRead(friendId);
      if (data.code !== 200) {
        throw new Error(data.message || '标记消息已读失败');
      }
      privateFriendsStore.markFriendAsRead(friendId);
    } catch (error) {
      console.error('标记私信已读失败:', error);
    } finally {
      markingReadFriendIds.delete(friendId);
      if (pendingReadFriendIds.delete(friendId)) {
        void markMessagesAsRead(friendId, true);
      }
    }
  }

  async function loadFriendProfile(friendId: string): Promise<void> {
    if (!friendId) {
      await friendProfileStore.loadFriendProfile('');
      return;
    }

    if (currentUserId.value && friendId === currentUserId.value) {
      await router.replace('/messages');
      return;
    }

    await friendProfileStore.loadFriendProfile(friendId);
    if (friendProfileStore.friendId === friendId && friendProfileStore.friendProfile) {
      void markMessagesAsRead(friendId);
    }
  }

  function handleSseMessage(message: SseMessage): void {
    if (message.scene !== SseEventBusScene.PRIVATE) {
      return;
    }
    const senderId = message.from === undefined ? '' : String(message.from);
    if (senderId && senderId === currentFriendId.value) {
      void chatPanel.value?.fetchIncrementMessages();
      void markMessagesAsRead(senderId, true);
    } else if (!senderId) {
      refreshFriendList();
    }
  }

  function handleSseEvent(event: Event): void {
    handleSseMessage((event as CustomEvent<SseMessage>).detail);
  }

  function addSseListener(): void {
    window.addEventListener(PRIVATE_SSE_MESSAGE_EVENT, handleSseEvent);
  }

  function removeSseListener(): void {
    window.removeEventListener(PRIVATE_SSE_MESSAGE_EVENT, handleSseEvent);
  }

  onActivated(addSseListener);
  onDeactivated(removeSseListener);

  watch(
    () => route.name === 'PrivateMessages'
      ? String(route.params.friendId || '')
      : null,
    (friendId) => {
      if (friendId === null) {
        return;
      }
      currentFriendId.value = friendId;
      void loadFriendProfile(friendId);
    },
    { immediate: true }
  );

  onBeforeUnmount(() => {
    removeSseListener();
    friendProfileStore.clearFriendProfile();
  });

  return {
    currentFriendId,
    currentUserId,
    friendProfile,
    isLoadingProfile,
    profileError,
    profileNotFound,
    friendDisplayName,
    refreshFriendList,
    markMessagesAsRead,
    loadFriendProfile,
  };
}
