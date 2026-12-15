import { defineStore } from 'pinia';
import { privateMessageApi } from '../api/private-message.api';
import type { PrivateFriend } from '../../shared/types/user.types';

export const usePrivateFriendsStore = defineStore('privateFriends', {
  state: () => ({
    friends: [] as PrivateFriend[],
    query: '',
    isLoading: false,
    loadError: '',
    requestId: 0,
  }),

  actions: {
    async loadFriends(query = this.query): Promise<void> {
      const requestId = ++this.requestId;
      this.query = query;
      this.isLoading = true;
      this.loadError = '';

      try {
        const { data } = await privateMessageApi.fetchFriends(query);
        if (requestId !== this.requestId) {
          return;
        }
        if (data.code !== 200) {
          throw new Error(data.message || '私信列表加载失败');
        }
        this.friends = (data.friend?.records ?? []).map((item) => ({
            ...item,
            unread: Number(item.unread) || 0,
            }));
      } catch (error) {
        if (requestId === this.requestId) {
          this.loadError = '私信列表加载失败，请稍后重试。';
          console.error('获取私信列表失败:', error);
        }
      } finally {
        if (requestId === this.requestId) {
          this.isLoading = false;
        }
      }
    },

    markFriendAsRead(friendId: string): void {
      const friend = this.friends.find((item) => String(item.id) === friendId);
      if (friend) {
        friend.unread = 0;
      }
    },

    recordIncomingMessage(friendId: string): void {
      const friend = this.friends.find((item) => String(item.id) === friendId);
      if (!friend) {
        if (!this.isLoading) {
          void this.loadFriends();
        }
        return;
      }
      friend.unread = (friend.unread || 0) + 1;
    },
  },
});
