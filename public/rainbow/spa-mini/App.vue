<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import MainNav from './components/MainNav.vue';
import SubNav from './components/SubNav.vue';
import FeedbackOffcanvas from '../shared/components/FeedbackOffcanvas.vue';
import GlobalAlert from '../shared/components/GlobalAlert.vue';

const featureLogo = new URL('../../common/images/blv-rainbow-logo-trail.png', import.meta.url).href;

const route = useRoute();
const mobileNavOpen = ref(false);
const feedbackVisible = ref(false);

function openFeedback(): void {
  mobileNavOpen.value = false;
  feedbackVisible.value = true;
}

// 移动端切换频道或路由时自动收起侧边抽屉
watch(
  () => route.fullPath,
  () => {
    mobileNavOpen.value = false;
  }
);


</script>

<template>
  <!-- 移动端抽屉遮罩层 -->
  <div v-if="mobileNavOpen"  class="offcanvas-backdrop fade show d-xxl-none" style="z-index: 1040" @click="mobileNavOpen = false">
  </div>

  <col-container>
    <!-- 侧边双栏容器：桌面端常驻展示，移动端滑出展示主导航 + 次级导航 -->
    <div class="sidebar-drawer" :class="{ 'is-open': mobileNavOpen }">
      <MainNav @open-feedback="openFeedback" />
      <SubNav />
    </div>

    <!-- 右侧主视图区域 -->
    <col-content>
      <header>
        <div class="d-flex justify-content-between h-100 align-items-center text-white">
          <div class="d-flex align-items-center logo">
            <a href="#" class="d-flex align-items-center text-white text-decoration-none" @click.prevent>
              <div class="align-middle">
                <img :src="featureLogo" class="feature-logo" alt="Logo" />
              </div>
            </a>
          </div>
          <div class="toggle-nav">
            <button @click="mobileNavOpen = true" class="navbar-toggler p-2" type="button" aria-label="Toggle mcSidebar navigation">
              <svg xmlns="http://w3.org" width="24" height="24" class="bi" fill="currentColor" viewBox="0 0 16 16">
                <path fill-rule="evenodd" d="M2.5 11.5A.5.5 0 0 1 3 11h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4A.5.5 0 0 1 3 7h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4A.5.5 0 0 1 3 3h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z"></path>
              </svg>
            </button>
          </div>
        </div>
      </header>

      <router-view />
    </col-content>
  </col-container>

  <FeedbackOffcanvas v-model="feedbackVisible" />
  <GlobalAlert />
</template>
