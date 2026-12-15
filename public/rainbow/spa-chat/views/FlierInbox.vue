<script setup lang="ts">
import { onMounted, ref } from 'vue';
import ReportModal from '../../shared/components/ReportModal.vue';
import type { FlierRecord } from '../api/flier.api';
import { EnvWebsite } from '../../shared/constants/tm.constant';
import { useFlierFeed } from '../composables/useFlierFeed';
import FlierInboxHeader from '../components/flier-inbox/FlierInboxHeader.vue';
import FlierInboxFeedLoadingState from '../components/flier-inbox/FlierInboxFeedLoadingState.vue';
import FlierInboxFeedErrorState from '../components/flier-inbox/FlierInboxFeedErrorState.vue';
import FlierInboxFeedEmptyState from '../components/flier-inbox/FlierInboxFeedEmptyState.vue';
import FlierInboxFlierFeedList from '../components/flier-inbox/FlierInboxFlierFeedList.vue';

defineOptions({ name: 'FlierInboxView' });

const currentDomain = window.location.hostname === 'localhost' ? EnvWebsite.LOCAL : EnvWebsite.PROD;
const emit = defineEmits<{
  (event: 'open-mobile-nav'): void;
}>();

const feedContainer = ref<HTMLElement | null>(null);
const reportModalVisible = ref(false);
const reportSceneUrl = ref('');

const getFlierUrl = (flierId: string) => `${currentDomain}/flier/${flierId}`;
const {
  feed,
  isLoading,
  hasLoaded,
  pageError,
  loadPage,
  loadNextPage,
  handleFeedScroll,
  formatLikes,
  isFlierBusy,
  likeFlier,
  openCta,
  shareFlier,
  deleteFlier,
} = useFlierFeed({ getFlierUrl });

function openReportModal(flier: FlierRecord): void {
  reportSceneUrl.value = getFlierUrl(flier.flierId);
  reportModalVisible.value = true;
}

onMounted(() => {
  void loadPage(1);
});
</script>

<template>
  <FlierInboxHeader @open-mobile-nav="emit('open-mobile-nav')" />

  <section class="flier-page">
    <div ref="feedContainer" class="content-wrapper" @scroll.passive="handleFeedScroll">
      <FlierInboxFeedLoadingState v-if="isLoading && !hasLoaded" />
      <FlierInboxFeedErrorState
        v-else-if="pageError && feed.length === 0"
        :message="pageError"
        @retry="loadPage(1)"
      />
      <FlierInboxFeedEmptyState v-else-if="hasLoaded && feed.length === 0" />
      <FlierInboxFlierFeedList v-else
        :feed="feed"
        :is-loading="isLoading"
        :page-error="pageError"
        :is-flier-busy="isFlierBusy"
        :format-likes="formatLikes"
        @like-flier="likeFlier"
        @open-cta="openCta"
        @share-flier="shareFlier"
        @report-flier="openReportModal"
        @delete-flier="deleteFlier"
        @load-next-page="loadNextPage"
      />
    </div>

    <ReportModal
      v-model="reportModalVisible"
      scene="数字传单"
      :scene-url="reportSceneUrl"/>
  </section>
</template>

<style scoped lang="scss">
.flier-page {
  --flier-content-height: 100dvh;

  display: flex;
  width: 100%;
  height: var(--flier-content-height);
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background-color: #111;
}

.content-wrapper {
  width: 100%;
  height: var(--flier-content-height);
  min-height: 0;
  flex: 0 0 var(--flier-content-height);
  overflow-y: auto;
  scroll-behavior: smooth;
  scroll-snap-type: y mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}
</style>
