<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useOasisStore } from '../stores/oasis.store';
import TribeHero from '../views/TribeHero.vue';

const route = useRoute();
const oasisStore = useOasisStore();

const activeHandle = computed(
  () => oasisStore.announce?.handle || String(route.params.oasisHandle ?? '')
);

const currentTitle = computed(() => String(route.meta.title || '部落概况'));
</script>

<template>
  <TribeHero />

  <div class="insight-container">
    <div class="mt-2 d-flex">
      <!-- 桌面端左侧分类导航 -->
      <div class="insight-menu">
        <div class="transparent-category">
          <ul>
            <li>
              <router-link :to="`/${activeHandle}/metrics`" exact-active-class="active">
                <div class="transparent-category-item help-text-color">
                  <i class="bi bi-bar-chart me-1"></i> 部落概况
                </div>
              </router-link>
            </li>
            <li>
              <router-link :to="`/${activeHandle}/metrics/contributors`" active-class="active">
                <div class="transparent-category-item help-text-color">
                  <i class="bi bi-heart-pulse me-1"></i> 活跃成员
                </div>
              </router-link>
            </li>
            <li>
              <router-link :to="`/${activeHandle}/metrics/membership-order`" active-class="active">
                <div class="transparent-category-item help-text-color">
                  <i class="bi bi-file-text me-1"></i> 会员订阅
                </div>
              </router-link>
            </li>
          </ul>
        </div>
      </div>

      <!-- 右侧主体内容区 -->
      <div class="menu-content">
        <!-- 小屏幕下拉菜单 -->
        <div class="small-device-menu">
          <button class="btn dropdown-toggle small-device-menu-trigger me-1" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            <div class="contents">
              {{ currentTitle }}
            </div>
          </button>
          <ul class="dropdown-menu">
            <li>
              <router-link :to="`/${activeHandle}/metrics`" exact-active-class="active" class="dropdown-item">
                <i class="bi bi-check-lg check-icon"></i>
                <i class="bi bi-bar-chart"></i> 部落概况
              </router-link>
            </li>
            <li>
              <router-link :to="`/${activeHandle}/metrics/contributors`" active-class="active" class="dropdown-item">
                <i class="bi bi-check-lg check-icon"></i>
                <i class="bi bi-heart-pulse"></i> 活跃成员
              </router-link>
            </li>
            <li>
              <router-link :to="`/${activeHandle}/metrics/membership-order`" active-class="active" class="dropdown-item">
                <i class="bi bi-check-lg check-icon"></i>
                <i class="bi bi-file-text"></i> 会员订阅
              </router-link>
            </li>
          </ul>
        </div>

        <!-- 子路由渲染出口 -->
        <router-view />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.insight-container {
  padding: 16px;
}

.insight-menu {
  padding-right: 20px;
  width: 220px;
  flex-shrink: 0;
}

.menu-content {
  width: calc(100% - 220px);
}

.transparent-category {
  position: sticky;
  top: 76px;

  ul {
    list-style-type: none;
    padding-left: 0;
    margin-bottom: 0;
  }

  a {
    text-decoration: none;

    &.active {
      color: #fff !important;

      .transparent-category-item {
        background: rgba(59, 130, 246, 0.12);
        border-left: 3px solid #3b82f6;
        color: #60a5fa;
      }
    }
  }
}

.transparent-category-item {
  padding: 10px 14px;
  margin-bottom: 4px;
  font-size: 14px;
  border-radius: 10px;
  transition: all 0.25s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.06);
    color: white;
  }
}

.help-text-color {
  color: #aaa;
}

/* 小屏幕菜单 */
.small-device-menu {
  display: none;
  margin-bottom: 0.5rem;
}

.small-device-menu-trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #a1a1aa;
  background: rgba(255, 255, 255, 0.03);
  transition: all 0.25s;

  &:hover {
    background: rgba(255, 255, 255, 0.06);
    border-color: rgba(255, 255, 255, 0.18);
    color: #fff;
  }

  .contents {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
}

.small-device-menu .dropdown-menu {
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: #1f1f1f;
  border-radius: 12px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);

  li:not(:first-child) .dropdown-item {
    margin-top: 2px;
  }

  .dropdown-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    width: 200px;
    color: #a1a1aa;
    border-radius: 8px;
    transition: all 0.15s;

    .check-icon {
      visibility: hidden;
    }

    &.active {
      color: #60a5fa;
      background: rgba(59, 130, 246, 0.1);

      .check-icon {
        visibility: visible;
      }
    }

    &:hover {
      background: rgba(255, 255, 255, 0.06);
      color: #fff;
    }
  }
}

@media (max-width: 1024px) {
  .small-device-menu {
    display: block;
  }

  .insight-menu {
    display: none;
  }

  .menu-content {
    width: 100%;
  }
}
</style>
