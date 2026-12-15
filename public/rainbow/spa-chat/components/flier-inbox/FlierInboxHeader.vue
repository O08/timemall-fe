<script setup lang="ts">
const featureLogo = new URL('../../../../common/images/blv-rainbow-logo-trail.png', import.meta.url).href;

const emit = defineEmits<{
  (event: 'open-mobile-nav'): void;
}>();
</script>

<template>
  <header class="flier-header">
    <div class="d-flex justify-content-between h-100 align-items-center text-white">
      <div class="d-flex align-items-center logo">
        <a href="#" class="d-flex align-items-center text-white text-decoration-none" @click.prevent>
          <div class="align-middle">
            <img :src="featureLogo" class="feature-logo" />
          </div>
        </a>
      </div>
      <div class="toggle-nav">
        <button class="navbar-toggler p-2" type="button" aria-label="打开导航" @click="emit('open-mobile-nav')">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" class="bi" fill="currentColor" viewBox="0 0 16 16">
            <path fill-rule="evenodd" d="M2.5 11.5A.5.5 0 0 1 3 11h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4A.5.5 0 0 1 3 7h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4A.5.5 0 0 1 3 3h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z"></path>
          </svg>
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped lang="scss">
.flier-header {
  position: fixed;
  z-index: 1020;
  top: 0;
  left: 0;
  width: 100%;
  height: 56px;
  background: unset;
}
</style>
