<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useOasisStore } from '../stores/oasis.store';

const route = useRoute();
const router = useRouter();
const oasisStore = useOasisStore();

// 只要没有显式声明 allowBanned: true 的页面，在部落封禁时一律拦截
const shouldRedirectBanned = computed(
  () => oasisStore.isBanned && !route.meta.allowBanned
);

watch(
  shouldRedirectBanned,
  (blocked) => {
    if (blocked) {
      const handle = oasisStore.announce?.handle || String(route.params.oasisHandle ?? '');
      router.replace(`/${handle}`);
    }
  },
  { immediate: true }
);

</script>
<template>
  <router-view v-if="!shouldRedirectBanned" />
</template>
