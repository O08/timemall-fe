<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { oasisApi } from '../../shared/api/oasis.api';

import { useOasisNavStore } from '../../shared/stores/oasisNav.store';
import { copyToClipboard } from '../../shared/utils/clipboard.util';
import { EnvWebsite } from '../../shared/constants/tm.constant';
import { useAlert } from '../../shared/composables/useAlert';
import { vThrottleClick } from '../../shared/directives/throttleClick';




export interface OasisChannelItem {
  oasisChannelId: string;
  channelName: string;
  channelDesc?: string;
  appLogo?: string;
  appViewUrl?: string;
  appAdminUrl?: string;
  [key: string]: unknown;
}

const route = useRoute();
const oasisNavStore = useOasisNavStore();
const { showAlert } = useAlert();

const items = ref<(string)[]>([]);
const channelList = ref<OasisChannelItem[]>([]);
const isLoading = ref(true);

const currentDomain = window.location.hostname === 'localhost' ? EnvWebsite.LOCAL : EnvWebsite.PROD;


// 拖拽排序状态
const dragIndex = ref<number | null>(null);
const dragOverIndex = ref<number | null>(null);

// 三点菜单展开状态
const openMenuId = ref<string | null>(null);

// 永久删除确认弹窗状态
const deleteTarget = ref<OasisChannelItem | null>(null);
const deleteConfirmInput = ref('');
const isDeleting = ref(false);

const oasisHandle = computed(() => (route.params.oasisHandle as string) || '');


const oasisId = computed(() => {
  return   oasisNavStore.oasisInfo?.id || '';
});
// 为不同卡片循环分配十六进制主题色，用于计算光晕与透明边框
const cardColors = ['#8f7de5'];

function getCardColor(index: number): string {
  return cardColors[index % cardColors.length];
}

const canConfirmDelete = computed(() => {
  if (!deleteTarget.value) return false;
  return deleteConfirmInput.value.trim() === deleteTarget.value.channelName.trim();
});


function getChannelData(ochId: string): OasisChannelItem | undefined {
  return channelList.value.find((e) => String(e.oasisChannelId) === String(ochId));
}

function toggleMenu(ochId: string ): void {
  openMenuId.value = openMenuId.value === ochId ? null : ochId;
}

function closeAllMenus(): void {
  openMenuId.value = null;
}

// 复制频道访问链接
async function copyChannelLink(channel?: OasisChannelItem): Promise<void> {
  closeAllMenus();
  if (!channel) return;

  const fullUrl = `${currentDomain}/${oasisHandle.value}/channel/${channel?.oasisChannelId}`;

  const ok = await copyToClipboard(fullUrl);
  if (ok) {
    showAlert('已成功复制链接到剪贴板');
  } else {
    showAlert('有黑魔法，复制失败，尝试再次复制或者其他方式~');
  }
}

// 获取当前频道下的子频道/应用列表
async function fetchChannelList(): Promise<void> {
  if (!oasisId.value){
    isLoading.value = false;
    items.value = [];
    return;
  } 
  isLoading.value = true;
  oasisApi.fetchOasisChannelList(oasisId.value)
    .then((response) => {
      if (response.data?.code === 200) {
        items.value = response.data.sort || [];
        channelList.value = response.data.channel || [];
      } else {
        showAlert(`获取频道概览列表失败：${response.data?.message || '未知错误'}`);
      }
    })
    .catch((err) => {
      console.error('获取频道概览列表失败:', err);
      showAlert('获取频道概览列表失败，请检查网络或稍后重试');
    })
    .finally(() => {
      isLoading.value = false;
    });
}

// 打开高危删除确认弹窗
function openDeleteModal(ochId: string): void {
  closeAllMenus();
  const target = getChannelData(ochId);
  if (!target) return;
  deleteTarget.value = target;
  deleteConfirmInput.value = '';
}

function closeDeleteModal(): void {
  if (isDeleting.value) return;
  deleteTarget.value = null;
  deleteConfirmInput.value = '';
}

// 执行永久删除子频道
async function confirmDeleteChannel(): Promise<void> {
  if (!deleteTarget.value || !canConfirmDelete.value || isDeleting.value) return;
  const targetId = deleteTarget.value.oasisChannelId;
  isDeleting.value = true;

  oasisApi.removeOasisChannel(targetId)
    .then(async (response) => {
      if (response.data?.code === 200) {
        deleteTarget.value = null;
        deleteConfirmInput.value = '';
        showAlert('频道已永久删除');
        await fetchChannelList();
      } else {
        showAlert(`删除失败：${response.data?.message || '未知错误'}`);
      }
    })
    .catch((err: any) => {
      console.error('删除频道失败:', err);
      showAlert(`删除失败：${err?.message || '网络异常'}`);
    })
    .finally(() => {
      isDeleting.value = false;
    });
}

// 同步拖拽后的排序到后端
async function refreshChannelSort(): Promise<boolean> {
  if (!oasisId.value) return Promise.resolve(false);

  return oasisApi.sortOasisChannels(oasisId.value, JSON.stringify(items.value))
    .then((response) => {
      if (response.data?.code === 200) {
        showAlert('频道排序已更新');
        return true;
      }
      showAlert(`同步排序失败：${response.data?.message || '未知错误'}`);
      return false;
    })
    .catch((err) => {
      console.error('同步排序失败:', err);
      showAlert('同步排序失败，请检查网络或稍后重试');
      return false;
    });
}

// 原生拖拽排序交互
function onDragStart(index: number): void {
  closeAllMenus();
  dragIndex.value = index;
}

function onDragEnter(index: number): void {
  if (dragIndex.value === null || dragIndex.value === index) return;
  dragOverIndex.value = index;
}

async function onDrop(index: number): Promise<void> {
  if (dragIndex.value === null || dragIndex.value === index) {
    dragIndex.value = null;
    dragOverIndex.value = null;
    return;
  }

  const prevItems = [...items.value];
  const movedItem = items.value.splice(dragIndex.value, 1)[0];
  items.value.splice(index, 0, movedItem);

  dragIndex.value = null;
  dragOverIndex.value = null;

  const isSuccess = await refreshChannelSort();
  if (!isSuccess) {
    items.value = prevItems;
  }
}

function onDragEnd(): void {
  dragIndex.value = null;
  dragOverIndex.value = null;
}

watch(
  oasisId,
  (newId) => {
    if (newId) {
      fetchChannelList();
    }
  },
  { immediate: true }
);

onMounted(() => {
  document.addEventListener('click', closeAllMenus);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', closeAllMenus);
});
</script>
<template>
  <div class="channels-page">

    <div class="shell">
      <div class="d-flex align-items-center text-white-50 gap-2 mb-4">
        <i class="bi bi-bell me-1"></i>
        <span class="small">特别提示：拖动频道调整顺序</span>
      </div>

      <!-- 频道卡片网格 -->
      <div v-if="!isLoading && items.length > 0" class="grid">
        <article v-for="(item, index) in items" :key="item" class="card"
          :class="{
            'menu-open': openMenuId === item,
            'drop-in': dragOverIndex === index
          }"
          draggable="true"
          @dragstart="onDragStart(index)"
          @dragenter.prevent="onDragEnter(index)"
          @dragover.prevent
          @drop="onDrop(index)"
          @dragend="onDragEnd">
          <!-- 卡片顶部光晕与轨道装饰 -->
          <div class="decoration">
            <svg class="orbit" viewBox="0 0 240 126" fill="none">
              <path d="M104-28c0 70.7 57.3 128 128 128" :stroke="getCardColor(index)" stroke-opacity=".12"/>
              <path  d="M145-30c0 47.5 38.5 86 86 86" :stroke="getCardColor(index)" stroke-opacity=".16"/>
              <circle cx="199" cy="88"  r="2" :fill="getCardColor(index)" fill-opacity=".35"/>
              <circle cx="219" cy="69" r="1.5" :fill="getCardColor(index)" fill-opacity=".22"/>
            </svg>
          </div>
          <div class="order">
            <div class="order-value">
              <span  class="order-badge">
                <span>{{ String(index + 1).padStart(3, '0') }}</span>
              </span>
            </div>
          </div>
          <!-- 卡片主体内容 -->
          <div class="card-body">
            <div class="logo">
              <img :src="getChannelData(item)?.appLogo" :alt="getChannelData(item)?.channelName" class="logo-img"/>
            </div>
            <div class="content">
              <h2 class="channel-name">
                {{ getChannelData(item)?.channelName || '未命名频道' }}
              </h2>
              <p class="description">
                {{ getChannelData(item)?.channelDesc || '暂无频道描述' }}
              </p>
            </div>
          </div>

          <div class="divider"></div>
          <!-- 卡片底部操作栏 -->
          <footer class="card-footer">
            <a  :href="`${getChannelData(item)?.appAdminUrl}?och=${getChannelData(item)?.oasisChannelId}`" target="_blank" class="settings text-decoration-none">
              <span class="settings-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </span>
              <span>频道设置</span>
              <span class="arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </a>

            <!-- 更多操作三点菜单 -->
            <div class="more-wrap ms-auto" @click.stop>
              <button :aria-expanded="openMenuId === item" @click="toggleMenu(item)"  type="button" class="more" aria-label="更多操作">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="5" r="1.75" />
                  <circle cx="12" cy="12" r="1.75" />
                  <circle cx="12" cy="19" r="1.75" />
                </svg>
              </button>

              <div class="menu" :class="{ open: openMenuId === item }" role="menu">
                <a @click="closeAllMenus" :href="`/${oasisHandle}/channel/${getChannelData(item)?.oasisChannelId}`" target="_blank" class="menu-item text-decoration-none" role="menuitem">
                  <span class="menu-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </span>
                  <span class="menu-copy">
                    <span class="menu-title">打开频道</span>
                    <span class="menu-note">在新窗口中查看</span>
                  </span>
                  <span class="menu-arrow">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </span>
                </a>

                <button @click="copyChannelLink(getChannelData(item))"  type="button" class="menu-item" role="menuitem">
                  <span class="menu-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </span>
                  <span class="menu-copy">
                    <span class="menu-title">复制频道链接</span>
                    <span class="menu-note">分享给其他人</span>
                  </span>
                </button>

                <div class="menu-separator"></div>

                <button  @click="openDeleteModal(item)" type="button" class="menu-item menu-item--danger" role="menuitem">
                  <span class="menu-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                    </svg>
                  </span>
                  <span class="menu-copy">
                    <span class="menu-title">删除频道</span>
                    <span class="menu-note">此操作不可恢复</span>
                  </span>
                </button>
              </div>
            </div>
          </footer>
        </article>
      </div>

      <!-- 空状态引导 -->
      <div v-if="!isLoading && items.length == 0" class="not-found-resource py-5">
        <div class="empty-vector-icon">
          <i class="bi bi-boombox fs-1"></i>
        </div>
        <h4>未找到频道</h4>
        <p class="mb-3">试试从应用中心中添加吧。</p>
        <router-link :to="`/${oasisHandle}/apps`" class="btn btn-primary btn-sm px-4">
          前往应用中心
        </router-link>
      </div>
    </div>

    <!-- 删除频道二次确认弹窗 -->
    <Teleport to="body">
      <div v-if="deleteTarget"  class="delete-modal-backdrop" @click.self="closeDeleteModal">
        <div class="delete-modal-card" role="dialog" aria-modal="true" aria-labelledby="deleteModalTitle">
          <div class="d-flex align-items-start gap-3 mb-3">
            <div class="delete-warning-icon flex-shrink-0">
              <i class="bi bi-exclamation-triangle-fill"></i>
            </div>
            <div>
              <h5 id="deleteModalTitle" class="modal-title">永久删除此频道？</h5>
              <p class="text-secondary small mb-0">
                频道数据与配置将被一并删除，且无法恢复。
              </p>
            </div>
          </div>

          <div class="mb-4 confirm-field">
            <label for="confirmChannelNameInput">
              请输入 <span class="confirm-name">{{ deleteTarget.channelName }}</span> 确认
            </label>
            <input id="confirmChannelNameInput" v-model="deleteConfirmInput" type="text"
              :placeholder="deleteTarget.channelName"
              autocomplete="off" @keyup.enter="confirmDeleteChannel"/>
          </div>

          <div class="d-flex justify-content-between">
            <button type="button" class="btn btn-sm btn-secondary px-3" :disabled="isDeleting" @click="closeDeleteModal">
              取消
            </button>
            <button type="button" class="btn btn-sm btn-danger px-3" :disabled="!canConfirmDelete || isDeleting" v-throttle-click="confirmDeleteChannel">
              <span v-if="isDeleting" class="spinner-border spinner-border-sm me-1" role="status"></span>
              <span>永久删除</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
<style scoped lang="scss">
.channels-page {
  position: relative;
  min-height: 100%;
  padding: 24px;
  overflow-x: hidden;
}

.shell {
  position: relative;
  max-width: 1560px;
  margin: 0 auto;
}


.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  padding-bottom: 242px;
}

.card {
  position: relative;
  display: flex;
  min-height: 248px;
  flex-direction: column;
  border: 1px solid #302d2c;
  border-radius: 8px;
  background: #2e2e2e70;
  cursor: grab;
  transition: transform 0.2s, border-color 0.2s, background 0.2s, box-shadow 0.2s;

  &:hover {
    transform: translateY(-1px);
    border-color: #413c3a;
    background: #252525;
    box-shadow: 0 18px 45px rgba(12, 8, 6, 0.2);
  }

  &:active {
    cursor: grabbing;
  }

  &.menu-open {
    z-index: 10;
    border-color: #554e70;
  }

  &.drop-in {
    border-style: dashed;
    border-color: #8f7de5;
    box-shadow: 0 0 0 2px rgba(143, 125, 229, 0.25);
  }
}

.decoration {
  position: absolute;
  inset: 0 0 auto;
  height: 126px;
  overflow: hidden;
  border-radius: 14px 14px 0 0;
  pointer-events: none;
}

.order {
  position: absolute;
  z-index: 1;
  top: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.order-value {
  font-size: 12.5px;
  font-weight: 300;
  font-variant-numeric: tabular-nums;
  letter-spacing: -.04em;
  line-height: 1;
  color: #757a81;
}

.orbit {
  position: absolute;
  top: 0;
  right: 0;
  width: 240px;
  height: 126px;
  opacity: 0.5;
}

.card-body {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 12px;
}

.logo {
  display: flex;
  width: 48px;
  height: 48px;
  align-items: center;
  justify-content: center;
  border: 1px solid #2f2f2f;
  border-radius: 11px;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.16);

  svg,
  .logo-img {
    width: 28px;
    height: 28px;
    object-fit: contain;
    border-radius: 6px;
  }
}

.content {
  min-width: 0;
  margin-top: 20px;
}

.channel-name {
  overflow: hidden;
  margin: 0;
  color: #f3f0ee;
  font-size: 18px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: -0.025em;
  text-overflow: ellipsis;
  white-space: nowrap;
  word-break: break-all;
}

.description {
  display: -webkit-box;
  overflow: hidden;
  min-height: 46px;
  margin: 8px 0 0;
  color: #98918e;
  font-size: 14px;
  line-height: 1.65;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  word-break: break-all;
}

.divider {
  height: 1px;
  margin: 0 12px;
  background: #2f2f2f;
}

.card-footer {
  display: flex;
  height: 58px;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px;
  border-top: none;
  background: transparent;
}

.settings {
  display: inline-flex;
  height: 40px;
  align-items: center;
  gap: 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  padding: 0 8px;
  color: #c9c2bf;
  font-size: 13px;
  font-weight: 500;
  transition: color 0.2s, background 0.2s;

  &:hover {
    color: #eee9e6;
    background: rgba(255, 255, 255, 0.035);

    .arrow {
      color: #9e92d6;
      opacity: 1;
      transform: translateX(0);
    }
  }
}

.settings-icon {
  display: flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: rgba(143, 125, 229, 0.09);
  color: #aa9ced;
}

.settings-icon svg,
.arrow svg,
.more svg,
.menu-icon svg,
.menu-arrow svg {
  width: 16px;
  height: 16px;
}

.arrow {
  display: flex;
  color: #6f686f;
  opacity: 0;
  transform: translateX(-4px);
  transition: transform 0.2s, opacity 0.2s, color 0.2s;
}

.more-wrap {
  position: relative;
}

.more {
  display: flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #77716f;
  transition: color 0.2s, background 0.2s;

  &:hover,
  &[aria-expanded='true'] {
    color: #eee9e6;
    background: rgba(255, 255, 255, 0.035);

  }
}

.menu {
  position: absolute;
  z-index: 30;
  top: 54px;
  right: -6px;
  display: none;
  width: 220px;
  padding: 6px;
  border: 1px solid #403c46;
  border-radius: 14px;
  background: #2e2e2e;
  box-shadow: 0 24px 64px rgba(6, 4, 10, 0.58), inset 0 1px rgba(255, 255, 255, 0.035);
  backdrop-filter: blur(20px);

  &.open {
    display: block;
  }
}

.menu-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  padding: 8px 10px;
  text-align: left;
  transition: background 0.2s;

  & + .menu-item {
    margin-top: 2px;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.045);

    .menu-arrow {
      color: #9e92d6;
      transform: translateX(2px);
    }
  }
}


.menu-item--danger {
  background: #38282d;

  &:hover {
    background: #452b31;
  }

  .menu-icon {
    background: rgba(214, 93, 103, 0.1);
    color: #df737c;
  }

  .menu-title {
    color: #e88990;
  }

  .menu-note {
    color: #95666a;
  }
}

.menu-icon {
  display: flex;
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.045);
  color: #918a87;
}

.menu-copy {
  min-width: 0;
  flex: 1;
}

.menu-title {
  display: block;
  color: #c9c3c0;
  font-size: 13px;
  font-weight: 500;
}

.menu-note {
  display: block;
  margin-top: 2px;
  color: #77706d;
  font-size: 10px;
}

.menu-arrow {
  display: flex;
  color: #655f5c;
  transition: transform 0.2s, color 0.2s;
}

.menu-separator {
  height: 1px;
  margin: 6px 0;
  background: #39363e;
}

.delete-modal-card{
  .modal-title{
    font-size: 18px;
    letter-spacing: -.02em;
  }
  .delete-warning-icon{
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    background-color: #2e2e2e9d;
    color: #df737c;
    font-size: 18px;
  }
  .confirm-field { margin-top: 20px; }
  .confirm-field label { color: #8b8481; font-size: 12px; line-height: 20px; }
  .confirm-name {
    color: #d8d2cf; font-weight: 500;
    word-break: break-word;
  }
  .confirm-field input {
    width: 100%;
    height: 40px;
    margin-top: 8px;
    padding: 0 12px;
    border: 1px solid #333;
    border-radius: 8px;
    background: #1a1a1a;
    color: #eeeae8;
    font-size: 13px;
  }
  .confirm-field input:focus { border-color: #8f7de5; box-shadow: 0 0 0 2px rgba(143, 125, 229, .15); outline: 0; }
  
}

.not-found-resource {
  border: 1px solid #302d2c;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  background-color: #2e2e2e9d;
  width: 100%;
  min-height: 360px;
  height: calc(100dvh - 120px);

  img {
    height: 145px;
    object-fit: contain;
  }

  h4 {
    font-size: 20px;
    line-height: 1.25;
    font-weight: 600;
    margin-bottom: 8px;
    color: #f3f0ee;
  }

  p {
    font-size: 14px;
    line-height: 1.5;
    color: #98918e;
  }
}
@media (width <= 1399.98px) {
  .channels-page {
    padding: 24px 16px;
    min-height: unset;
    height: calc(100dvh - 56px);
  }
  .not-found-resource {
    height: calc(100dvh - 160px);
  }
}

/* 响应式网格断点 */
@media (max-width: 1280px) {
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .channels-page {
    padding: 16px 12px;
  }

  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* 永久删除二次确认弹窗（挂载在 body 下） */
.delete-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1055;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background-color: rgba(0, 0, 0, 0.5);
}

.delete-modal-card {
  width: 100%;
  max-width: 420px;
  padding: 12px;
  background-color: #1d1d1d;
  border: 1px solid #333;
  border-radius: 10px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
}

.empty-vector-icon {
  color: #4e5058 !important;
  margin-bottom: 24px;
  transition: color 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s ease;

  &:hover {
    color: #5865f2 !important;
    transform: scale(1.05);
  }
}
</style>
