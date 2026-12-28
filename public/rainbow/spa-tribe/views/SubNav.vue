<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';
import { useOasisStore } from '../stores/oasis.store';
import type { OasisChannelItem } from '../../shared/types/oasis.types';

import OasisOptions from '../components/oasis-options/OasisOptions.vue';
import OasisFastLink from '../components/OasisFastLink.vue';
const route = useRoute();
const oasisNavStore = useOasisNavStore();
const oasisStore = useOasisStore();

// 统一读取路由参数 :oasisHandle 和 :chn
const currentOasisHandle = computed(() => String(route.params.oasisHandle ?? ''));
const currentChannelId = computed(() => String(route.params.chn ?? ''));

// 监听部落 handle 变化，主动触发公告、快捷链接与频道列表加载
watch(
  currentOasisHandle,
  async (handle) => {
    if (handle) {
      await oasisStore.loadAnnounceAndChannelList(handle);
    }
  },
  { immediate: true }
);

// 构建以 oasisChannelId 为键的 O(1) 查找表，匹配接口返回结构
const channelMetaMap = computed<Record<string, OasisChannelItem>>(() => {
  const map: Record<string, OasisChannelItem> = {};
  for (const item of oasisStore.channelList) {
    map[item.oasisChannelId] = item;
  }
  return map;
});

function getChannelData(channelId: string): OasisChannelItem {
  return (
    channelMetaMap.value[channelId] || {
      oasisChannelId: channelId,
      channelName: '',
      appLogo: '',
      appAdminUrl: ''
    }
  );
}

async function handleJoinSuccess(): Promise<void> {
  await oasisNavStore.loadJoinedOases();
}

async function handleUnfollowSuccess(): Promise<void> {
  await oasisNavStore.loadJoinedOases();
}
</script>

<template>
  <col-nav-sub>
    <!-- 顶部部落名称与下拉操作菜单 -->
    <div v-if="oasisStore.oasisId">
      <OasisOptions
        :oasis_announce="oasisStore.announce"
        :oasis_id="oasisStore.oasisId"
        @follow-success="handleJoinSuccess"
        @unfollow-success="handleUnfollowSuccess"
      />
    </div>

    <div class="nav-sub-container">
      <div class="nav-sub-list">
        <OasisFastLink :links="oasisStore.fastLinks" />

        <router-link :to="`/${currentOasisHandle}`" :class="{ 'nav-sub-link-active': route.meta.subNav === 'home' }" class="nav-link nva-link-default p-2 ms-3 d-flex flex-row align-items-center">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-house preview-icon"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          <span>主页</span>
        </router-link>

        <div v-if="oasisStore.shouldShowEmptyState" class="channel-state-container">
          <div class="assistant-card">
            <div class="card-illustration">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org">
                <rect x="8" y="8" width="20" height="20" rx="4" stroke="#5865F2" stroke-width="2" stroke-dasharray="4 4"/>
                <rect x="36" y="8" width="20" height="20" rx="4" stroke="#4E5058" stroke-width="2"/>
                <rect x="8" y="36" width="20" height="20" rx="4" stroke="#4E5058" stroke-width="2"/>
                <circle cx="46" cy="46" r="10" stroke="#5865F2" stroke-width="2"/>
                <path d="M46 42V50M42 46H50" stroke="#5865F2" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
        
            <div class="card-content">
              <h3 class="card-title">定制频道内容</h3>
              <p class="card-subtitle">当前部落尚未检索到频道数据，利用频道助手提供的小组件，编排、定义您的个性化社群</p>
            </div>
        
            <div class="card-actions">
              <a  class="text-decoration-none" :href="`/${currentOasisHandle}/channels`">
                <button class="btn-primary">
                  <svg class="btn-icon" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3V13M3 8H13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                  配置频道
                </button>
              </a>
            
            </div>
          </div>
        </div>

        <div v-for="channel in oasisStore.channelSort" :key="channel" :class="{ 'channel-active': currentChannelId === channel }"  class="w-100 position-relative sub-channel-box">
          <router-link :to="`/${currentOasisHandle}/channel/${getChannelData(channel).oasisChannelId}`" class="nav-link nva-link-default p-2 ms-3 d-flex flex-row align-items-center"  active-class="nav-sub-link-active">
            <img class="channel-app-logo" :src="getChannelData(channel).appLogo" alt="logo"/>
            <span class="link-title">{{ getChannelData(channel).channelName }}</span>
          </router-link>
        </div>
      </div>
    </div>
  </col-nav-sub>
</template>

<style scoped lang="scss">
.nav-sub-container {
  overflow-y: scroll;
  height: calc(100% - 60px);
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  .nav-link {
    margin-bottom: 2px;
    margin-right: 12px;
    font-size: 14px;
    font-weight: 400;
    cursor: pointer;

    span {
      padding-left: 10px;
    }

    .channel-app-logo {
      width: 22px;
      height: 22px;
      object-fit: contain;
      flex-shrink: 0;
    }

    .link-title {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.nva-link-default {
  color: #757a81;

  &:hover,
  &.nav-sub-link-active {
    background-color: rgba(45, 44, 44, 0.9);
    color: rgba(255, 255, 255, 0.7);
    border-radius: 5px;

    .channel-app-logo {
      filter: brightness(1.8);
    }
  }
}

.nav-sub-link-active {
  background-color: rgba(45, 44, 44, 0.9);
  color: rgba(255, 255, 255, 0.7);
  border-radius: 5px;

  .channel-app-logo {
    filter: brightness(1.8);
  }
}

.sub-channel-box {
  .channel-options {
    display: none;
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 2;

    &.isAdmin {
      opacity: 0;
      display: block;
      transition: opacity 0.15s ease-in-out;
    }

    .btn {
      padding: 2px 6px;
      font-size: 12px;
      line-height: 1.2;
    }
  }

  &:hover .channel-options.isAdmin,
  &.channel-active .channel-options.isAdmin {
    opacity: 1;
  }
}

.nav-sub-list {
  margin-bottom: 40px;
}
.nav-sub-container .nav-link i {
    font-size: 16px;
}

.channel-state-container {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 12px;


  .assistant-card {
    max-width: 400px;
    width: 100%;
    background: #1f1f1f;
    border: 1px solid #35373c;
    border-radius: 6px;
    padding: 32px 12px;
    text-align: center;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  }

  .card-illustration {
    margin-bottom: 24px;
    transition: transform 0.3s ease;
  }

  .assistant-card:hover .card-illustration {
    transform: translateY(-4px);
  }

  .card-title {
    color: #f2f3f5;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.3px;
    margin: 0 0 10px 0;
  }

  .card-subtitle {
    color: #949ba4;
    font-size: 12px;
    line-height: 1.6;
    margin: 0 0 28px 0;
  }

  .card-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }

  .btn-primary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    height: 40px;
    background-color: #5865f2;
    color: #ffffff;
    border: none;
    border-radius: 6px;
    padding: 8px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.15s ease, transform 0.1s ease;
  }

  .btn-primary:hover {
    background-color: #4752c4;
  }

  .btn-primary:active {
    transform: scale(0.98);
  }


}
</style>