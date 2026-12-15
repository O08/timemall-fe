import axios from 'axios';
import { defineStore } from 'pinia';
import { privateMessageApi } from '../api/private-message.api';
import type { PrivateFriend } from '../../shared/types/user.types';

export const usePrivateFriendProfileStore = defineStore('privateFriendProfile', {
  state: () => ({
    friendId: '',
    friendProfile: null as PrivateFriend | null,
    profiles: {} as Record<string, PrivateFriend>,
    isLoading: false,
    profileError: '',
    profileNotFound: false,
    requestId: 0,
  }),

  actions: {
    async loadFriendProfile(friendId: string): Promise<void> {
      if (!friendId) {
        this.requestId += 1;
        this.friendId = '';
        this.friendProfile = null;
        this.isLoading = false;
        this.profileError = '';
        this.profileNotFound = false;
        return;
      }

      if (this.friendId === friendId && (this.isLoading || this.friendProfile)) {
        return;
      }

      const requestId = ++this.requestId;
      this.friendId = friendId;
      this.profileError = '';

      const cachedProfile = this.profiles[friendId];
      if (cachedProfile) {
        this.friendProfile = cachedProfile;
        this.isLoading = false;
        this.profileNotFound = false;
        return;
      }

      this.friendProfile = null;
      this.profileNotFound = false;
      this.isLoading = true;
      try {
        const { data } = await privateMessageApi.fetchFriendProfile(friendId);
        if (requestId !== this.requestId) {
          return;
        }
        if (data.code === 404 || (data.code === 200 && !data.profile?.id)) {
          this.profileNotFound = true;
        }
        if (data.code !== 200 || !data.profile?.id) {
          throw new Error(data.message || '无法加载联系人资料');
        }
        this.friendProfile = data.profile;
        this.profiles[friendId] = data.profile;
      } catch (error) {
        if (requestId === this.requestId) {
          if (axios.isAxiosError(error) && error.response?.status === 404) {
            this.profileNotFound = true;
          }
          this.profileError = error instanceof Error ? error.message : '无法加载联系人资料';
          if (!this.profileNotFound) {
            console.error('获取私信联系人资料失败:', error);
          }
        }
      } finally {
        if (requestId === this.requestId) {
          this.isLoading = false;
        }
      }
    },

    clearFriendProfile(): void {
      this.requestId += 1;
      this.friendId = '';
      this.friendProfile = null;
      this.isLoading = false;
      this.profileError = '';
      this.profileNotFound = false;
    },
  },
});
