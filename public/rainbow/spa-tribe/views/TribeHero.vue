<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useOasisStore } from '../stores/oasis.store';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';

const route = useRoute();
const oasisStore = useOasisStore();
const oasisNavStore = useOasisNavStore();

const freezeIcon = new URL('../../../common/icon/freeze-oasis.svg', import.meta.url).href;

const announce = computed(() => oasisStore.announce);
const activeHandle = computed(
  () => announce.value?.handle || String(route.params.oasisHandle ?? '')
);

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = oasisNavStore.oasisAvatarDefault;
  }
}
</script>

<template>
  <div class="hero-container">
    <div class="hero-info">
      <div>
        <img class="oasis-avatar"
          :src="announce?.avatar || oasisNavStore.oasisAvatarDefault"
          :alt="announce?.title"
          @error.once="handleAvatarError" />
      </div>
      <div class="oasis-info">
        <h2>{{ announce?.title }}</h2>
        <p>{{ announce?.subTitle }}</p>
      </div>
    </div>
    <div v-if="announce?.mark === '4'" class="oasis-blocked-icon-box">
      <img :src="freezeIcon" alt="oasis already blocked" />
    </div>
  </div>

  <div class="oasis-nav-tabs">
    <div class="nav-tabs-inner">
      <nav class="tabs-list">
        <router-link class="tab-item" exact-active-class="active" :to="`/${activeHandle}`">
          <i class="bi bi-megaphone"></i>
          <span>公告</span>
        </router-link>

        <!-- 如果委托、数据后续也迁入 SPA，可同步替换为 <router-link active-class="active" :to="..."> -->
        <a
          class="tab-item"
          :class="{ active: route.path === `/${activeHandle}/commission` }"
          :href="`/${activeHandle}/commission`"
        >
          <i class="bi bi-stickies"></i>
          <span>委托</span>
        </a>
        <a
          class="tab-item"
          :class="{ active: route.path === `/${activeHandle}/metrics` }"
          :href="`/${activeHandle}/metrics`"
        >
          <i class="bi bi-activity"></i>
          <span>数据</span>
        </a>
      </nav>
    </div>
  </div>
</template>

<style scoped lang="scss">
.hero-container {
  position: relative;
  background: linear-gradient(180deg, #68a4fd 0%, rgba(152, 193, 255, 0.1) 100%);
  height: 210px;
}

.oasis-avatar {
  width: 160px;
  height: 160px;
  border-radius: 10px;
  object-fit: cover;
}

.hero-info {
  position: relative;
  display: flex;
  flex-direction: row;
  align-items: baseline;
  padding-left: 24px;
  padding-top: 24px;

  h2 {
    white-space: pre-wrap;
    text-overflow: ellipsis;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    display: -webkit-box;
    overflow: hidden;
  }

  p {
    line-height: 16px;
    font-size: 12px;
    color: #fff;
    margin-bottom: 0;
    word-break: break-all;
    white-space: pre-wrap;
    text-overflow: ellipsis;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    display: -webkit-box;
    overflow: hidden;
  }
}

.oasis-info {
  display: flex;
  flex-direction: column;
  padding-left: 12px;
  padding-right: 12px;
  max-width: calc(100% - 172px);
}

.oasis-blocked-icon-box {
  position: absolute;
  top: 72px;
  left: 116px;
  transform: rotate(45deg);

  img {
    height: 28px;
  }
}

/* ===== 组织导航栏 ===== */

.oasis-nav-tabs {
  position: sticky;
  top: 0;
  z-index: 1020;
  background: linear-gradient(180deg, #1a1a1a 0%, #141414 100%);
  border-bottom: 1px solid #252525;
}

.nav-tabs-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  max-width: 100%;
}

.tabs-list {
  display: flex;
  gap: 4px;

  .tab-item:first-child{
    padding-left: 0;
  }
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 20px;
  color: #6c757d;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  position: relative;
  transition: all 0.2s ease;

  i {
    font-size: 16px;
    transition: transform 0.2s;
  }

  &:hover {
    color: #adb5bd;

    i {
      transform: scale(1.1);
    }
  }

  &.active {
    color: #fff;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 32px;
      height: 3px;
      background: linear-gradient(90deg, var(--bs-primary), #0dcaf0);
      border-radius: 3px 3px 0 0;
    }
  }
}

@media (max-width: 767.98px) {
  .nav-tabs-inner {
    padding: 0 16px;
  }
  .oasis-nav-tabs{
    top: 56px;
  }

  .tab-item {
    padding: 14px 12px;
    font-size: 13px;
    gap: 6px;

    i {
      font-size: 14px;
    }

    &.active::after {
      width: 24px;
    }
  }

  .hero-info {
    flex-direction: column;
    gap: 8px;
    padding-top: 16px;
    padding-left: 16px;

    h2 {
      width: 100%;
      min-width: 100%;
      max-width: 100%;
    }
  }

  .oasis-info {
    max-width: calc(100% - 24px);
    padding: 0;
  }

  .oasis-avatar {
    width: 144px;
    height: 144px;
    aspect-ratio: 1;
  }

  .hero-container {
    height: 262px;
  }
}
</style>
