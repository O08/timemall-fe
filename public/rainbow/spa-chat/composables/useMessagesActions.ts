import { ref, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { privateMessageApi } from '../api/private-message.api';
import { useAlert } from '../../shared/composables/useAlert';

interface UseMessagesActionsOptions {
  currentFriendId: Ref<string>;
  refreshFriendList(): void;
  closeClearConfirmation(): void;
}

export function useMessagesActions({
  currentFriendId,
  refreshFriendList,
  closeClearConfirmation,
}: UseMessagesActionsOptions) {
  const router = useRouter();
  const { showAlert } = useAlert();
  const isClearingConversation = ref(false);

  async function clearConversation(): Promise<void> {
    const friendId = currentFriendId.value;
    if (!friendId || isClearingConversation.value) {
      return;
    }

    isClearingConversation.value = true;
    try {
      const { data } = await privateMessageApi.deleteAllMessages(friendId);
      if (data.code !== 200) {
        throw new Error(data.message || '清空消息失败');
      }
      refreshFriendList();
      closeClearConfirmation();
      await router.replace('/messages');
    } catch (error) {
      console.error('清空私信失败:', error);
      await showAlert(error instanceof Error ? error.message : '清空私信失败，请稍后重试。');
    } finally {
      isClearingConversation.value = false;
    }
  }

  return {
    isClearingConversation,
    clearConversation,
  };
}
