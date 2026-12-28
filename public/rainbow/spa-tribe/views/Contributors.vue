<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useOasisStore } from '../stores/oasis.store';
import { useUserStore } from '../../shared/stores/user.store';
import { useDocumentTitle } from '../../shared/composables/useDocumentTitle';
import { oasisApi } from '../../shared/api/oasis.api';
import { formatAmount } from '../../shared/utils/common.util';


interface MemberContributeItem {
  brandId?: string;
  brandName: string;
  title?: string;
  avatar?: string;
  amount: number;
}

const oasisStore = useOasisStore();
const userStore = useUserStore();
// 声明式同步浏览器标签页标题
useDocumentTitle(() =>
  oasisStore.announce?.title ? `${oasisStore.announce.title} - 活跃成员` : undefined
);

const searchQuery = ref('');
const records = ref<MemberContributeItem[]>([]);
const loading = ref(false);

const defaultAvatarImage = computed(() => userStore.defaultAvatarImage);

function handleAvatarError(event: Event): void {
  const target = event.target as HTMLImageElement | null;
  if (target) {
    target.src = defaultAvatarImage.value;
  }
}

async function loadMembers(): Promise<void> {
  const id = oasisStore.oasisId;
  if (!id) return;

  loading.value = true;
  try {
    const res = await oasisApi.fetchOasisMembers(id, searchQuery.value);
    if (res.data.code === 200 && res.data.member) {
      records.value = res.data.member.records ?? [];
    }
  } finally {
    loading.value = false;
  }
}

// 监听部落 ID 就绪或切换部落时自动拉取排行榜
watch(
  () => oasisStore.oasisId,
  (id) => {
    if (id) {
      searchQuery.value = '';
      loadMembers();
    }
  },
  { immediate: true }
);
</script>

<template>
    <section class="section-member-grid">
      <!-- 搜索栏 -->
      <div class="member-search-bar">
        <div class="search-input-wrapper">
          <i class="bi bi-search"></i>
          <input v-model.trim="searchQuery" type="text" placeholder="搜索成员..." autocomplete="off" @keyup.enter="loadMembers" />
        </div>
      </div>

      <!-- 有数据时显示排行榜 -->
      <div v-if="records.length > 0" class="ranking-list">
        <div class="ranking-header">
          <span class="col-rank">排名</span>
          <span class="col-member">成员</span>
          <span class="col-contrib">贡献</span>
        </div>
        <div class="ranking-body">
          <div v-for="(record, index) in records" :key="record.brandId" class="ranking-item" :class="{ 'is-top-3': index < 3 }" :style="{ '--i': index }">
            <div class="rank-badge" :class="`rank-${index + 1}`">
              <i v-if="index === 0" class="bi bi-trophy-fill"></i>
              <i v-else-if="index === 1" class="bi bi-award-fill"></i>
              <i v-else-if="index === 2" class="bi bi-award"></i>
              <template v-else>{{ index + 1 }}</template>
            </div>

            <div class="member-profile">
              <div class="avatar-wrapper">
                <img :src="record.avatar || defaultAvatarImage" :alt="record.brandName" @error.once="handleAvatarError" />
              </div>
              <div class="profile-text">
                <div class="name ellipsis-1">{{ record.brandName }}</div>
                <div class="title ellipsis-1">{{ record.title }}</div>
              </div>
            </div>

            <div class="contrib-info">
              <div class="contrib-value">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-gem preview-icon"><path d="M10.5 3 8 9l4 13 4-13-2.5-6"/><path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z"/><path d="M2 9h20"/></svg>
                <span>{{ formatAmount(record.amount) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else-if="!loading" class="member-empty-state">
        <div class="empty-visual">
          <div class="pulse-ring"></div>
          <div class="pulse-ring delay-1"></div>
          <div class="pulse-ring delay-2"></div>
          <div class="orbit-ring">
            <div class="orbit-dot"></div>
            <div class="orbit-dot delay"></div>
          </div>
          <div class="empty-icon-box">
            <i class="bi bi-people"></i>
          </div>
        </div>
        <h4>暂无数据</h4>
        <p>邀请更多成员加入，一起建设部落吧</p>
      </div>
    </section>
</template>

<style scoped lang="scss">
.section-member-grid {
  padding-bottom: 24px;
}

.member-search-bar {
  margin-bottom: 24px;
}

.search-input-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 0 18px;
  height: 48px;
  transition: all 0.25s ease;

  &:focus-within {
    border-color: rgba(251, 191, 36, 0.5);
    background: rgba(255, 255, 255, 0.06);
    box-shadow: 0 0 0 4px rgba(251, 191, 36, 0.08);
  }

  i {
    color: #71717a;
    font-size: 15px;
  }

  input {
    all: unset;
    flex: 1;
    font-size: 14px;
    color: #e4e4e7;

    &::placeholder {
      color: #52525b;
    }
  }
}

/* ===== 排行榜列表 ===== */
.ranking-list {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
  overflow: hidden;
}

.ranking-header {
  display: grid;
  grid-template-columns: 70px 1fr 140px;
  padding: 14px 24px;
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 11px;
  font-weight: 600;
  color: #71717a;
  text-transform: uppercase;
  letter-spacing: 0.1em;

  .col-contrib {
    text-align: right;
  }
}

.ranking-item {
  display: grid;
  grid-template-columns: 70px 1fr 140px;
  align-items: center;
  padding: 14px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  animation: itemSlideIn 0.4s ease forwards;
  animation-delay: calc(var(--i) * 0.04s);
  opacity: 0;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: rgba(251, 191, 36, 0.04);

    .rank-badge {
      background: rgba(255, 255, 255, 0.08);
      border-color: rgba(255, 255, 255, 0.15);
      color: #a1a1aa;
    }

    .avatar-wrapper img {
      border-color: rgba(251, 191, 36, 0.4);
      transform: scale(1.05);
    }

    .profile-text .name {
      color: #fbbf24;
    }

    .contrib-value {
      color: #e4e4e7;
    }
  }

  &.is-top-3 {
    background: linear-gradient(90deg, rgba(251, 191, 36, 0.05) 0%, transparent 70%);

    &:hover {
      background: linear-gradient(90deg, rgba(251, 191, 36, 0.1) 0%, transparent 70%);

      .contrib-value {
        color: #fcd34d;
      }
    }

    .contrib-value {
      color: #fbbf24;
    }
  }
}

@keyframes itemSlideIn {
  from {
    opacity: 0;
    transform: translateX(-10px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

/* 排名徽章 */
.rank-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  font-size: 13px;
  font-weight: 700;
  color: #71717a;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  font-family: 'SF Mono', 'Monaco', monospace;
  transition: all 0.2s ease;

  &.rank-1 {
    background: linear-gradient(135deg, #fcd34d, #f59e0b);
    border-radius: 50%;
    color: #78350f;
    font-size: 16px;
    box-shadow: 0 4px 16px rgba(251, 191, 36, 0.35);

    i {
      font-size: 16px;
    }
  }

  &.rank-2 {
    background: linear-gradient(135deg, #e2e8f0, #94a3b8);
    border-radius: 50%;
    color: #334155;
    font-size: 15px;

    i {
      font-size: 15px;
    }
  }

  &.rank-3 {
    background: linear-gradient(135deg, #fed7aa, #ea580c);
    border-radius: 50%;
    color: #fff;
    font-size: 14px;

    i {
      font-size: 14px;
    }
  }
}

/* 成员信息 */
.member-profile {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.avatar-wrapper {
  width: 44px;
  height: 44px;
  flex-shrink: 0;

  img {
    width: 100%;
    height: 100%;
    border-radius: 12px;
    object-fit: cover;
    border: 2px solid rgba(255, 255, 255, 0.08);
    transition: all 0.25s ease;
  }
}

.profile-text {
  min-width: 0;
  flex: 1;

  .name {
    font-size: 14px;
    font-weight: 600;
    color: #e4e4e7;
    margin-bottom: 3px;
    transition: color 0.2s;
  }

  .title {
    font-size: 12px;
    color: #52525b;
  }
}

.ellipsis-1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 贡献度 */
.contrib-info {
  display: flex;
  justify-content: flex-end;
}

.contrib-value {
  font-size: 14px;
  font-weight: 600;
  color: #71717a;
  font-family: 'SF Mono', 'Monaco', monospace;
  display: flex;
  align-items: center;
  gap: 4px;
}


.member-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.02) 0%, rgba(251, 191, 36, 0.02) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  text-align: center;

  .empty-visual {
    position: relative;
    width: 160px;
    height: 160px;
    margin-bottom: 32px;
  }

  .pulse-ring {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2px solid rgba(251, 191, 36, 0.15);
    animation: pulseExpand 3s ease-out infinite;

    &.delay-1 {
      animation-delay: 1s;
    }

    &.delay-2 {
      animation-delay: 2s;
    }
  }

  .orbit-ring {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 120px;
    height: 120px;
    border-radius: 50%;
    border: 1px dashed rgba(251, 191, 36, 0.25);
    animation: orbitSpin 20s linear infinite;
  }

  .orbit-dot {
    position: absolute;
    width: 10px;
    height: 10px;
    background: linear-gradient(135deg, #fbbf24, #f59e0b);
    border-radius: 50%;
    top: -5px;
    left: 50%;
    transform: translateX(-50%);
    box-shadow: 0 0 12px rgba(251, 191, 36, 0.5);

    &.delay {
      top: auto;
      bottom: -5px;
      background: linear-gradient(135deg, #a78bfa, #8b5cf6);
      box-shadow: 0 0 12px rgba(139, 92, 246, 0.5);
    }
  }

  .empty-icon-box {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 80px;
    height: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(145deg, rgba(251, 191, 36, 0.12), rgba(251, 191, 36, 0.03));
    border: 1px solid rgba(251, 191, 36, 0.2);
    border-radius: 50%;
    animation: iconFloat 4s ease-in-out infinite;

    i {
      font-size: 36px;
      color: #fbbf24;
      opacity: 0.85;
    }
  }

  h4 {
    font-size: 20px;
    font-weight: 600;
    color: #e4e4e7;
    margin-bottom: 12px;
  }

  p {
    font-size: 14px;
    color: #71717a;
    line-height: 1.7;
    max-width: 300px;
    margin-bottom: 28px;
  }
}

@keyframes pulseExpand {
  0% {
    transform: translate(-50%, -50%) scale(0.5);
    opacity: 0.8;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.2);
    opacity: 0;
  }
}

@keyframes orbitSpin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

@keyframes iconFloat {
  0%,
  100% {
    transform: translate(-50%, -50%) translateY(0);
  }
  50% {
    transform: translate(-50%, -50%) translateY(-8px);
  }
}

/* ===== 响应式设计 ===== */
@media (max-width: 48rem) {
  .ranking-list {
    border-radius: 14px;
  }

  .ranking-header,
  .ranking-item {
    grid-template-columns: 50px 1fr 90px;
    padding: 12px 14px;
  }

  .ranking-header {
    font-size: 10px;
  }

  .rank-badge {
    width: 28px;
    height: 28px;
    font-size: 12px;

    &.rank-1,
    &.rank-2,
    &.rank-3 {
      font-size: 12px;

      i {
        font-size: 12px;
      }
    }
  }

  .avatar-wrapper {
    width: 36px;
    height: 36px;

    img {
      border-radius: 10px;
    }
  }

  .member-profile {
    gap: 10px;
  }

  .profile-text {
    .name {
      font-size: 13px;
    }

    .title {
      display: none;
    }
  }


  .contrib-value {
    font-size: 12px;
  }


  .search-input-wrapper {
    height: 44px;
    border-radius: 12px;
    padding: 0 14px;
  }

  .member-empty-state {
    padding: 60px 24px;
    border-radius: 14px;

    .empty-visual {
      width: 130px;
      height: 130px;
      margin-bottom: 24px;
    }

    .orbit-ring {
      width: 100px;
      height: 100px;
    }

    .orbit-dot {
      width: 8px;
      height: 8px;
      top: -4px;

      &.delay {
        bottom: -4px;
      }
    }

    .empty-icon-box {
      width: 64px;
      height: 64px;

      i {
        font-size: 28px;
      }
    }

    h4 {
      font-size: 18px;
    }

    p {
      font-size: 13px;
      max-width: 260px;
    }
  }
}
</style>
