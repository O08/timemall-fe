import { defineStore } from 'pinia';
import { oasisApi } from '../api/oasis.api';
import { useUserStore } from './user.store';


const oasisAvatarDefault = new URL('../../images/oasis-default-building.jpeg', import.meta.url).href;


export interface OasisItem {
  id?: string;
  handle?: string;
  title?: string;
  avatar?: string;
  [key: string]: unknown;
}

export const useOasisNavStore = defineStore('oasisNav', {
  state: () => ({
    oasisAvatarDefault,
    joinedOases: [] as OasisItem[],
    invitedOases: [] as OasisItem[],
    oasisInfo: {} as OasisItem
  }),

  actions: {
    async loadInvitedOases(): Promise<void> {
      try {
        const userStore = useUserStore();
        if (!userStore.brandId && !userStore.authInitFinish) {
          await userStore.fetchUserInfo();
        }
        if (!userStore.brandId) return;

        const { data } = await oasisApi.getAListOfInvitedOases(userStore.brandId);
        if (data.code === 200) {
          this.invitedOases = data.invited?.records || [];
        }
      } catch (error) {
        console.error('加载受邀部落列表失败:', error);
      }
    },

    async loadJoinedOases(): Promise<void> {
      try {
        const { data } = await oasisApi.getAListOfJoinedOases('');
        if (data.code === 200) {
          this.joinedOases =  data.joined?.records || [];
        }
      } catch (error) {
        console.error('加载已加入部落列表失败:', error);
      }
    },

    async loadOasisInfoUsingHandle(handle: string): Promise<void> {
      try {
        const { data } = await oasisApi.loadAnnounceUsingHandle(handle);
        if (data.code === 200) {
          this.oasisInfo = data.announce || {};
        }
      } catch (error) {
        console.error('加载部落信息失败:', error);
      }
    },

    async loadSubNav(): Promise<void> {
      await Promise.all([
        this.loadInvitedOases(),
        this.loadJoinedOases()
      ]);
    }
  }
});
