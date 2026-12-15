<script setup lang="ts">
import type { FlierRecord } from '../../api/flier.api';

const props = defineProps<{
  feed: FlierRecord[];
  isLoading: boolean;
  pageError: string;
  isFlierBusy(flier: FlierRecord): boolean;
  formatLikes(likes: FlierRecord['likes']): string;
}>();

const emit = defineEmits<{
  (event: 'like-flier', flier: FlierRecord): void;
  (event: 'open-cta', flier: FlierRecord): void;
  (event: 'share-flier', flierId: FlierRecord['flierId']): void;
  (event: 'report-flier', flier: FlierRecord): void;
  (event: 'delete-flier', flier: FlierRecord): void;
  (event: 'load-next-page'): void;
}>();

const defaultAvatar = new URL('../../../../common/icon/panda-kawaii.svg', import.meta.url).href;

function handleAvatarError(event: Event): void {
  const image = event.currentTarget;
  if (image instanceof HTMLImageElement) {
    image.src = defaultAvatar;
  }
}
</script>

<template>
  <div class="feed-container">
    <section v-for="flier in feed" :key="flier.flierCopyId" class="slide-page">
      <div
        class="video-card"
        :style="{ backgroundImage: `url('${flier.contentLink}')` }"
        role="img"
        :aria-label="flier.title">
        <div class="bottom-info">
          <div class="flier-info">
            <span class="ad-icon">推广</span>
            <span class="flier-info__title">{{ flier.title }}</span>
          </div>
          <div class="description">{{ flier.description }}</div>
        </div>
      </div>

      <div class="right-actions">
        <div class="avatar-box">
          <a :href="`/rainbow/discovery-partner/${encodeURIComponent(String(flier.authorBrandId))}`" target="_blank" rel="noopener">
            <img class="avatar" :src="flier.authorAvatar || defaultAvatar" :alt="`${flier.title} 发布者`" @error.once="handleAvatarError"/>
          </a>
        </div>

        <button type="button" class="action-btn"
          :class="{ liked: flier.hasLike === '1' }"
          :disabled="isFlierBusy(flier)"
          :aria-label="`点赞，${formatLikes(flier.likes)} 个赞`"
          @click="emit('like-flier', flier)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          <span class="action-label">{{ formatLikes(flier.likes) }}</span>
        </button>

        <button v-if="flier.ctaLink" type="button" class="action-btn"
          :disabled="isFlierBusy(flier)"
          @click="emit('open-cta', flier)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.53c-.26-.81-1-1.4-1.9-1.4h-1v-3c0-.55-.45-1-1-1h-6v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
          </svg>
          <span class="action-label">CTA</span>
        </button>

        <a :href="`/messages/${encodeURIComponent(String(flier.authorUserId))}`" class="action-link" target="_blank" rel="noopener" :aria-label="`私信 ${flier.title} 发布者`">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z" />
          </svg>
          <span class="action-label">私信</span>
        </a>

        <button type="button" class="action-btn" @click="emit('share-flier', flier.flierId)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92c0-1.61-1.31-2.92-2.92-2.92z" />
          </svg>
          <span class="action-label">分享</span>
        </button>

        <button type="button" class="action-btn" @click="emit('report-flier', flier)">
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M14.778.085A.5.5 0 0 1 15 .5V8a.5.5 0 0 1-.314.464L14.5 8l.186.464-.003.001-.006.003-.023.009a12 12 0 0 1-.397.15c-.264.095-.631.223-1.047.35-.816.252-1.879.523-2.71.523-.847 0-1.548-.28-2.158-.525l-.028-.01C7.68 8.71 7.14 8.5 6.5 8.5c-.7 0-1.638.23-2.437.477A20 20 0 0 1 3 9.342V15.5a.5.5 0 0 1-1 0V.5a.5.5 0 0 1 1 0v.282c.226-.079.496-.17.79-.26C4.606.272 5.67 0 6.5 0c.84 0 1.524.277 2.121.519l.043.018C9.286.788 9.828 1 10.5 1c.7 0 1.638-.23 2.437-.477a20 20 0 0 0 1.349-.476l.019-.007.004-.002h.001" />
          </svg>
          <span class="action-label">举报</span>
        </button>

        <button type="button" class="action-btn del" :disabled="isFlierBusy(flier)" @click="emit('delete-flier', flier)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
          </svg>
          <span class="action-label">删除</span>
        </button>
      </div>
    </section>

    <div v-if="pageError && feed.length > 0" class="feed-more-status feed-state-error" role="alert">
      <span>{{ pageError }}</span>
      <button type="button" class="btn btn-sm btn-outline-light ms-3" @click="emit('load-next-page')">
        重试
      </button>
    </div>
    <div v-else-if="isLoading" class="feed-more-status" role="status">
      <span class="spinner-border spinner-border-sm me-2"></span>
      正在加载内容...
    </div>
  </div>
</template>

<style scoped lang="scss">
.feed-container {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: center;
}

.slide-page {
  position: relative;
  display: flex;
  width: 100%;
  height: var(--flier-content-height);
  flex: 0 0 auto;
  align-items: end;
  justify-content: center;
  box-sizing: border-box;
  padding: 24px 0;
  scroll-snap-align: start;
}

.video-card {
  position: relative;
  width: 94vw;
  height: 100%;
  overflow: hidden;
  border-radius: 3px;
  background-color: #111;
  background-position: center;
  background-size: cover;
  transition: all 0.25s ease;
}

.ad-icon {
  letter-spacing: .08rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 16px;
  vertical-align: middle;
  border-radius: 4px;
  background: red;
  color: #fff;
  font-size: 8px;
  margin-right: 8px;
}

.right-actions {
  position: absolute;
  z-index: 1;
  right: 12px;
  bottom: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.avatar-box {
  width: 42px;
  height: 42px;
  margin-bottom: 4px;
}

.avatar {
  width: 100%;
  height: 100%;
  border: 2px solid #fff;
  border-radius: 50%;
  object-fit: cover;
}

.flier-info {
  text-align: left;
}

.action-btn,
.action-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0;
  border: 0;
  background: none;
  color: #b0b3b8;
  cursor: pointer;
  text-decoration: none;

  svg {
    width: 28px;
    height: 28px;
    filter: drop-shadow(1px 1px 2px rgb(0 0 0 / 60%));
  }

  &:hover {
    color: #fff;

    svg {
      fill: #fff;
    }
  }

  &:disabled {
    cursor: wait;
    opacity: 0.65;
  }
}

.action-label {
  margin-top: 3px;
  font-size: 11px;
  font-weight: 500;
  text-shadow: 1px 1px 3px rgb(0 0 0 / 90%);
}

.action-btn.liked svg {
  fill: #2d88ff;
}

.action-btn.del .action-label,.action-btn.del {
  color: #f87171;
}

.action-btn.del:hover svg{
    fill: #ff3b30;
}



.bottom-info {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 40px 75px 25px 15px;
  background: linear-gradient(transparent, rgb(0 0 0 / 60%) 40%, rgb(0 0 0 / 85%));
  color: #fff;
}

.flier-info__title {
  margin-bottom: 6px;
  font-size: 15px;
  font-weight: 700;
  overflow-wrap: anywhere;
  word-break: break-all;
  vertical-align: middle;
}

.description {
  opacity: 0.95;
  font-size: 13px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.feed-more-status {
  display: flex;
  min-height: 72px;
  align-items: center;
  justify-content: center;
  padding: 12px;
  color: #adb5bd;
}

.feed-state-error {
  color: #ff8b8b;
}

@media (min-width: 768px) {
  .slide-page {
    flex-direction: row;
    gap: 24px;
  }

  .video-card {
    width: auto;
    max-width: unset;
    aspect-ratio: 1 / 1.414;
    box-shadow: 0 10px 40px rgb(0 0 0 / 50%);
  }

  .right-actions {
    position: relative;
    right: auto;
    bottom: auto;
    gap: 24px;
  }

  .action-label {
    color: #b3b3b3;
    text-shadow: none;
  }

  .action-btn svg,
  .action-link svg {
    filter: none;
  }

  .bottom-info {
    padding: 40px 20px 25px;
  }
}

@media (max-width: 1399px) {
  .slide-page {
    background-color: rgb(46 46 46 / 62%);
  }
}

@media (max-width: 767px) {
  .slide-page {
    padding: 0;
  }

  .video-card {
    width: 100%;
    border-radius: 0;
  }
}
</style>
