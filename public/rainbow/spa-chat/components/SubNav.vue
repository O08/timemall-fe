<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { usePrivateFriendProfileStore } from '../stores/private-friend-profile.store';
import { usePrivateFriendsStore } from '../stores/private-friends.store';
import { storeToRefs } from 'pinia';

const defaultAvatar = new URL('../../../common/icon/panda-kawaii.svg', import.meta.url).href;
const route = useRoute();
const friendProfileStore = usePrivateFriendProfileStore();
const privateFriendsStore = usePrivateFriendsStore();
const query = ref('');
const { friends, isLoading, loadError } = storeToRefs(privateFriendsStore);
const currentFriendId = computed(() => String(route.params.friendId || ''));
type FriendListStatus =
  | 'loading'
  | 'error'
  | 'search-empty'
  | 'empty'
  | 'refreshing'
  | 'refresh-error'
  | 'ready';

const friendListStatus = computed<FriendListStatus>(() => {
  const hasFriends = friends.value.length > 0;
  if (isLoading.value) {
    return hasFriends ? 'refreshing' : 'loading';
  }
  if (loadError.value) {
    return hasFriends ? 'refresh-error' : 'error';
  }
  if (hasFriends) {
    return 'ready';
  }
  return privateFriendsStore.query.trim() ? 'search-empty' : 'empty';
});

const newFriendProfile = computed(() =>
  friendProfileStore.friendId === currentFriendId.value
    ? friendProfileStore.friendProfile
    : null
);
const isNewFriend = computed(() => {
  const profile = newFriendProfile.value;
  return Boolean(profile?.id && !friends.value.some((friend) => String(friend.id) === String(profile.id)));
});

function fetchFriends(): void {
  void privateFriendsStore.loadFriends(query.value);
}

function handleAvatarError(event: Event): void {
  const image = event.currentTarget;
  if (image instanceof HTMLImageElement) {
    image.src = defaultAvatar;
  }
}



onMounted(() => {
  void fetchFriends();
});

</script>

<template>
  <col-nav-sub class="private-sub-nav">
    <div class="nav-title ms-3 mt-3">
      <form class="nav-search-form" role="search" @submit.prevent="fetchFriends">
        <div class="nav-search-btn" aria-hidden="true">
          <i class="bi bi-search"></i>
        </div>
        <div class="nav-search-content">
          <input v-model="query" class="nav-search-input" type="text" autocomplete="off" maxlength="100" placeholder="搜索" aria-label="搜索联系人"/>
        </div>
      </form>

      <a href="/rainbow/discovery-partner" class="add-friend-link" aria-label="添加联系人" title="添加联系人">
        <i class="bi bi-plus"></i>
      </a>
    </div>

    <div class="nav-sub-container mt-3">
      <RouterLink to="/flier/inbox" class="nav-link p-2 ms-3 d-flex flex-row align-items-center" active-class="nav-sub-link-active">
        <div class="friend-avatar-tiny-container menu-flier">
          <div class="friend-avatar-wrapper">
            <div class="friend-avatar-tiny">
              <svg class="flier-icon"  viewBox="0 0 1280 1024" role="img" aria-label="数字传单" xmlns="http://www.w3.org/2000/svg">
                <path d="M64 64v896h1152V64H64z m0-64h1152a64 64 0 0 1 64 64v896a64 64 0 0 1-64 64H64a64 64 0 0 1-64-64V64a64 64 0 0 1 64-64z m246.272 429.056a128 128 0 1 1 0-256 128 128 0 0 1 0 256z m0-64a64 64 0 1 0 0-128 64 64 0 0 0 0 128zM55.808 934.592l-45.248-45.248 315.136-315.328a96 96 0 0 1 135.68-0.064l394.432 393.28-45.248 45.312-394.368-393.28a32 32 0 0 0-45.184 0L55.808 934.592z m528.064-213.056l-45.696-44.8 250.048-255.04a96 96 0 0 1 136.448-0.64l350.72 350.72-45.248 45.248-350.72-350.72-0.256-0.256a32 32 0 0 0-45.248 0.448l-250.048 255.04z" fill="currentColor"/>
              </svg>
            </div>
          </div>
        </div>
        <span class="link-title ms-2">数字传单</span>
      </RouterLink>

      <RouterLink  v-if="isNewFriend && newFriendProfile" :to="`/messages/${newFriendProfile.id}`" class="nav-link p-2 ms-3 d-flex flex-row align-items-center" active-class="nav-sub-link-active">
        <div class="friend-avatar-tiny-container">
          <div class="friend-avatar-wrapper">
            <img class="friend-avatar-tiny" :src="newFriendProfile.avatar || defaultAvatar" :alt="newFriendProfile.username || newFriendProfile.title" @error.once="handleAvatarError"/>
          </div>
        </div>
        <span class="link-title ms-2">
          {{ newFriendProfile.mark === '2' ? '账号已删除' : newFriendProfile.username || newFriendProfile.title }}
        </span>
      </RouterLink>

      <div v-if="friendListStatus === 'loading'"  class="friend-list-skeleton"  role="status" aria-label="正在加载私信列表">
        <span class="visually-hidden">正在加载私信...</span>
        <div v-for="row in 5" :key="row" class="friend-skeleton">
          <span class="friend-skeleton__avatar"></span>
          <span class="friend-skeleton__name"></span>
        </div>
      </div>
      <div v-else-if="friendListStatus === 'error'" class="nav-status nav-status--error" role="alert">
        <span class="nav-status__icon" aria-hidden="true">
          <i class="bi bi-exclamation-triangle"></i>
        </span>
        <span class="nav-status__message">{{ loadError }}</span>
        <button type="button" class="nav-status__retry" @click="fetchFriends">
          <span>重试</span>
          <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
        </button>
      </div>
      <div v-else-if="friendListStatus === 'search-empty'" class="nav-status nav-status--empty">
        <span class="nav-status__icon" aria-hidden="true">
          <i class="bi bi-search"></i>
        </span>
        <span class="nav-status__message">未找到匹配的联系人</span>
      </div>
      <div v-else-if="friendListStatus === 'empty'" class="nav-status nav-status--empty">
        <span class="nav-status__icon" aria-hidden="true">
          <i class="bi bi-chat-dots"></i>
        </span>
        <span class="nav-status__message">暂无私信</span>
      </div>
      <div v-else-if="friendListStatus === 'refreshing'" class="nav-status nav-status--inline" role="status">
        <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
        <span class="nav-status__message">正在更新联系人列表...</span>
      </div>
      <div v-else-if="friendListStatus === 'refresh-error'" class="nav-status nav-status--inline nav-status--error" role="alert">
        <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
        <span class="nav-status__message">列表更新失败</span>
        <button type="button" class="nav-status__retry" @click="fetchFriends">
          <span>重试</span>
          <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
        </button>
      </div>

      <RouterLink v-for="friend in friends" :key="friend.id"  :to="`/messages/${friend.id}`" class="nav-link nva-link-default p-2 ms-3 d-flex flex-row align-items-center" active-class="nav-sub-link-active">
        <div class="friend-avatar-tiny-container position-relative">
          <div class="friend-avatar-wrapper">
            <img class="friend-avatar-tiny" :src="friend.avatar || defaultAvatar" :alt="friend.title" @error.once="handleAvatarError"/>
          </div>
          <span v-if="friend.unread && friend.unread > 0" class="position-absolute start-100 translate-middle badge rounded-pill bg-danger" style="top: 4px">
            {{ friend.unread > 500 ? '500+' : friend.unread }}
            <span class="visually-hidden">未读消息</span>
          </span>
        </div>
        <span class="link-title ms-2">
          {{ friend.brandMark === '2' ? '账号已删除' : friend.title }}
        </span>
      </RouterLink>
    </div>
  </col-nav-sub>
</template>

<style scoped lang="scss">
.private-sub-nav {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.nav-title {
  display: flex;
  align-items: center;
  margin-right: 10px;
}

.nav-search-form {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
  padding: 0 4px 0 32px;
  overflow: hidden;
  border: 1px solid #000;
  border-radius: 4px;
  background-color: #000;
  opacity: 0.9;
}

.nav-search-btn {
  position: absolute;
  top: 1px;
  left: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: #8a8a8a;
}

.nav-search-content {
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
  height: 32px;
}

.nav-search-input {
  flex: 1;
  min-width: 0;
  padding-right: 8px;
  border: 0;
  outline: 0;
  background: transparent;
  box-shadow: none;
  color: #b0b3b8;
  font-size: 14px;
  line-height: 20px;
}

.nav-search-input::placeholder {
  color: #757a81;
}

.add-friend-link {
  margin-left: 10px;
  padding: 0.15rem 0.5rem;
  background-color: #000;
  color: #6495ed;
  font-size: 18px;
  text-decoration: none;
}

.add-friend-link:hover {
  color: #ff6464;
}

.nav-sub-container {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  .nav-link {
    margin-right: 12px;
    margin-bottom: 2px;
    color: #757a81;
    font-size: 14px;
    font-weight: 400;
    cursor: pointer;
    text-decoration: none;

    &:hover,
    &.nav-sub-link-active {
      border-radius: 5px;
      background-color: rgba(45, 44, 44, 0.9);
      color: #fff;
    }
  }

  .nav-sub-link-active {
    color: #ffffffb3;
  }
}

.friend-avatar-tiny-container,
.friend-avatar-wrapper,
.friend-avatar-tiny {
  width: 32px;
  height: 32px;
}

.friend-avatar-tiny-container {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  padding: 0;
}

.friend-avatar-wrapper,
.friend-avatar-tiny {
  position: relative;
  border-radius: 2px;
}

.friend-avatar-tiny {
  display: flex;
  align-items: center;
  justify-content: center;
  object-fit: cover;
}

.menu-flier {
  color: #757a81;
}

.flier-icon {
  width: 20px;
  height: 20px;
}

.nav-status {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  margin: 12px 14px;
  padding: 9px 10px;
  border: 1px solid rgb(255 255 255 / 6%);
  border-radius: 9px;
  background: rgb(255 255 255 / 3%);
  color: #a7aab2;
  font-size: 12px;
  line-height: 1.4;
}

.friend-list-skeleton {
  padding-top: 2px;
}

.friend-skeleton {
  display: flex;
  min-height: 48px;
  align-items: center;
  gap: 10px;
  margin: 0 12px 2px 16px;
  padding: 8px 12px;
}

.friend-skeleton__avatar,
.friend-skeleton__name {
  background: linear-gradient(
    100deg,
    rgb(255 255 255 / 5%) 20%,
    rgb(255 255 255 / 10%) 40%,
    rgb(255 255 255 / 5%) 60%
  );
  background-size: 200% 100%;
  animation: friend-skeleton-shimmer 1.5s ease-in-out infinite;
}

.friend-skeleton__avatar {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  border-radius: 3px;
}

.friend-skeleton__name {
  width: 56%;
  height: 10px;
  border-radius: 5px;
}

.friend-skeleton:nth-of-type(3n + 1) .friend-skeleton__name {
  width: 42%;
}

.friend-skeleton:nth-of-type(3n) .friend-skeleton__name {
  width: 68%;
}

@keyframes friend-skeleton-shimmer {
  to {
    background-position-x: -200%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .friend-skeleton__avatar,
  .friend-skeleton__name {
    animation: none;
  }
}

.nav-status__icon {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  place-items: center;
  border-radius: 8px;
  background: rgb(255 255 255 / 5%);
  color: #8d929c;
  font-size: 14px;
}

.nav-status__message {
  flex: 1;
  min-width: 0;
}


.nav-status--error .nav-status__icon {
  background: rgb(248 113 113 / 10%);
  color: #f08a8a;
}

.nav-status__retry {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #aeb9ee;
  font: inherit;
  cursor: pointer;
  transition: color 120ms ease, background-color 120ms ease;
}

.nav-status__retry:hover,
.nav-status__retry:focus-visible {
  color: #d3dbff;
}

.nav-status__retry:focus-visible {
  outline: 2px solid #5865f2;
  outline-offset: 3px;
}

.nav-status--inline {
  min-height: 30px;
  margin-block: 6px;
  padding: 5px 8px;
  border-color: transparent;
  background: transparent;
  color: #858a94;
  font-size: 11px;
}

.nav-status--inline.nav-status--error {
  color: #e5a0a0;
}

.link-title {
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>