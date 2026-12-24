<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useOasisStore } from '../stores/oasis.store';
import TribeHero from './TribeHero.vue';
import { useDocumentTitle } from '../../shared/composables/useDocumentTitle';



const route = useRoute();
const router = useRouter();
const oasisStore = useOasisStore();

const queryOasisId = computed(() => String(route.query.oasis_id ?? ''));

const announce = computed(() => oasisStore.announce);

// 判断富文本是否有实质内容（过滤 Quill 编辑器默认的 <p><br></p> 空标签）
const hasRiskContent = computed<boolean>(() => {
  const raw = announce.value?.risk ?? '';
  const plainText = raw.replace(/<[^>]+>/g, '').trim();
  const hasMedia = /<(img|video|iframe)\b/i.test(raw);
  return Boolean(plainText || hasMedia);
});

function handleAnnounceImgError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.style.display = 'none';
  }
}

useDocumentTitle(() =>
  oasisStore.announce?.title ? `${oasisStore.announce.title} | 部落` : undefined
);

// 支持 /rainbow/oasis/home?oasis_id=xxx 链接访问
onMounted(async () => {
  if (queryOasisId.value) {
    await oasisStore.loadAnnounceById(queryOasisId.value);
    if (oasisStore.oasisHandle && route.path === '/rainbow/oasis/home') {
      await router.replace(`/${oasisStore.oasisHandle}`);
    }
  }
});


</script>

<template>
  <TribeHero />
  <div class="oasis-announce-body">
    <div class="info-container mt-2">
      <div id="oasis_announce">
        <div class="template asset" data-alt-text="" data-caption="" data-id="39875611">
          <figure v-if="announce?.announceUrl">
            <img class="announceContent fit" :src="announce.announceUrl" :alt="announce.title" @error.once="handleAnnounceImgError" />
          </figure>
        </div>
      </div>

      <div id="oasis_risk">
        <div class="text-preline risk-info">
          <div class="ql-editor" v-html="announce?.risk"></div>
        </div>
      </div>

      <div v-if="!announce?.announceUrl && !hasRiskContent" class="empty-state">
        <div class="empty-animation">
          <div class="pulse-ring"></div>
          <div class="pulse-ring delay-1"></div>
          <div class="pulse-ring delay-2"></div>
          <div class="empty-icon">
            <i class="bi bi-boombox"></i>
          </div>
        </div>
        <h4>暂无数据</h4>
        <p>该部落暂未发布有关内容</p>
      </div>

      <div id="section3" class="spacer"></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.oasis-announce-body {
  height: calc(100% - 56px);
  display: flex;
  flex-direction: row;
  margin-left: 24px;
  margin-right: 24px;
}

.info-container {
  width: 100%;
  margin-top: 0.5rem;
  overflow: auto;
  scrollbar-width: none;
  margin-right: 3rem;

  &::-webkit-scrollbar {
    display: none;
  }
}

.spacer {
  height: 600px;
  display: block;
}

.text-preline {
  white-space: pre-line;
  width: 100%;
}

.announceContent,
.risk-info {
  max-width: 1200px;
  width: calc(100% - 20px);
}

.risk-info {
  font-size: 16px;
  line-height: 1.765;
}

:deep(.ql-editor) {
  word-break: break-all;

  pre {
    color: #f8f8f2;
    scrollbar-width: none;
    background-color: #2b2d31;
    border-radius: 3px;
    margin-top: 5px;
    margin-bottom: 5px;
    padding: 0.5rem;
    font-family: monospace;
    overflow: scroll;
  }

  blockquote {
    border-left: 4px solid #ccc;
    margin-top: 5px;
    margin-bottom: 5px;
    padding-left: 16px;
  }

  .ql-align-center {
    text-align: center;
  }

  .ql-align-right {
    text-align: right;
  }

  .ql-align-justify {
    text-align: justify;
  }
}

@media (max-width: 992px) {
  .oasis-announce-body {
    flex-direction: column;
  }
}

@media (min-width: 768px) and (max-width: 1024px) {
  .info-container {
    margin-right: 0;
  }

  .announceContent,
  .risk-info {
    width: 100%;
  }
}

@media (max-width: 576px) {


  .oasis-announce-body {
    margin-left: 12px;
    margin-right: 12px;
  }

  .info-container {
    margin-right: 0;
  }

  .announceContent,
  .risk-info {
    width: 100%;
  }
}




/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100px 40px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.02) 0%, rgba(59, 130, 246, 0.02) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  text-align: center;
}

.empty-animation {
  position: relative;
  width: 120px;
  height: 120px;
  margin-bottom: 28px;
}

.pulse-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  border: 2px solid rgba(59, 130, 246, 0.3);
  border-radius: 50%;
  animation: pulseRing 2s ease-out infinite;
}

.pulse-ring.delay-1 {
  animation-delay: 0.5s;
}

.pulse-ring.delay-2 {
  animation-delay: 1s;
}

@keyframes pulseRing {
  0% {
    transform: translate(-50%, -50%) scale(0.6);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.4);
    opacity: 0;
  }
}

.empty-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, rgba(59, 130, 246, 0.15), rgba(59, 130, 246, 0.05));
  border-radius: 50%;
}

.empty-icon i {
  font-size: 36px;
  color: #60a5fa;
  opacity: 0.8;
}

.empty-state h4 {
  font-size: 20px;
  font-weight: 600;
  color: #a1a1aa;
  margin-bottom: 10px;
}

.empty-state p {
  font-size: 14px;
  color: #71717a;
  max-width: 300px;
  margin-bottom: 24px;
}

</style>
