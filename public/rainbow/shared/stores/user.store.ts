import { defineStore } from 'pinia';
import { commonApi } from '../api/common.api';
import { goLoginPage, goWelcome } from '../utils/pagenav.util';
import { replaceBlvBiToMeSuffix } from '../utils/common.util';
import type { UserIdentity } from '../types/user.types';

const STORAGE_KEY = 'Tidentity001';
const defaultAvatarImage = new URL('../../../common/icon/panda-kawaii.svg', import.meta.url).href;

function readLocalIdentity(): UserIdentity | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: UserIdentity = JSON.parse(raw);
    if (parsed.expired && new Date(parsed.expired) < new Date()) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalIdentity(user: UserIdentity): UserIdentity {
  const expired = new Date();
  expired.setDate(expired.getDate() + 1);
  const data: UserIdentity = { ...user, expired: expired.toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}


export const useUserStore = defineStore('user', {
  state: () => {
    const cached = readLocalIdentity();
    return {
      identity: (cached || {}) as UserIdentity,
      isLoggedIn: Boolean(cached),
      authInitFinish: false,
      defaultAvatarImage
    };
  },

  getters: {
    brandId: (state): string => state.identity.brandId || '',
    brandName: (state): string => state.identity.brandName || ''
  },

  actions: {
    formatDomainSuffix(text: string): string {
      return replaceBlvBiToMeSuffix(text);
    },

    async fetchUserInfo(needPermission = false): Promise<boolean> {
      try {
        const { data } = await commonApi.getUserInfo();
        if (data.code === 200 && data.user) {
          this.isLoggedIn = true;
          this.identity = writeLocalIdentity(data.user);
          return true;
        }
        this.isLoggedIn = false;
        if (needPermission) {
          goLoginPage();
        }
        return false;
      } catch (error) {
        console.error('获取用户信息失败:', error);
        return false;
      } finally {
        this.authInitFinish = true;
      }
    },

    async logout(): Promise<void> {
      try {
        const { data } = await commonApi.logout();
        if (data.code === 200) {
          this.isLoggedIn = false;
          this.removeIdentity();
          goWelcome();
        }
      } catch (error) {
        console.error('退出登录失败:', error);
      }
    },

    removeIdentity(): void {
      this.identity = {};
      localStorage.removeItem(STORAGE_KEY);
    },

    async refreshIdentity(): Promise<void> {
      this.removeIdentity();
      await this.fetchUserInfo();
    }
  }
});
