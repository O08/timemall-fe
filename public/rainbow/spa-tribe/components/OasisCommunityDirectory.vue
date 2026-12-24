<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { Modal } from 'bootstrap';
import { useOasisNavStore } from '../../shared/stores/oasisNav.store';
import { oasisApi } from '../../shared/api/oasis.api';
import { formatCmpctNumber } from '../../shared/utils/common.util';
import { useAlert } from '../../shared/composables/useAlert';


export interface CommunityItem {
  id: string;
  handle: string;
  title: string;
  subtitle?: string;
  avatar?: string;
  membership: number;
  mark: string;
}

const oasisNavStore = useOasisNavStore();
const { showAlert } = useAlert();

const modalElement = ref<HTMLElement | null>(null);
let modalInstance: Modal | null = null;

const communityDirectorySearchKey = ref('');
const communityDirectory = ref<{ records: CommunityItem[] }>({
  records: []
});

const MARK_MAP: Record<string, string> = {
  '1': '草稿',
  '2': '运营中',
  '3': '无管理员',
  '4': '违规封禁'
};

function explainOasisMark(mark: string): string {
  return MARK_MAP[mark] || '未知';
}

function handleAvatarError(e: Event): void {
  const target = e.target as HTMLImageElement | null;
  if (target) {
    target.src = oasisNavStore.oasisAvatarDefault;
  }
}

async function retrieveCommunityGrid(): Promise<void> {
  try {
    const response = await oasisApi.getAListOfJoinedOases(communityDirectorySearchKey.value);
    if (response.data.code === 200) {
      communityDirectory.value = response.data.joined || { records: [] };
    } else {
      const error = '操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：' + response.data.message;
      showAlert(error);
    }
  } catch (err) {
    showAlert('操作失败，请检查网络、查阅异常信息或联系技术支持。');
  }
}

async function openModal(): Promise<void> {
  communityDirectorySearchKey.value = '';
  try {
    const response = await oasisApi.getAListOfJoinedOases(communityDirectorySearchKey.value);
    if (response.data.code === 200) {
      communityDirectory.value = response.data.joined || { records: [] };
      modalInstance?.show();
    } else {
      const error = '操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：' + response.data.message;
      showAlert(error);
    }
  } catch (err) {
    showAlert('操作失败，请检查网络、查阅异常信息或联系技术支持。');
  }
}

function closeModal(): void {
  modalInstance?.hide();
}

onMounted(() => {
  if (modalElement.value) {
    modalInstance = new Modal(modalElement.value);
  }
});

onBeforeUnmount(() => {
  modalInstance?.dispose();
  modalInstance = null;
});

// 暴露打开方法给父组件
defineExpose({
  openModal,
  closeModal,
  doShowCommunityDirectoryModalV: openModal
});
</script>

<template>
  <div ref="modalElement"
    class="modal fade community-directory"
    tabindex="-1"
    aria-modal="true"
    role="dialog">
    <div class="modal-dialog modal-fullscreen-lg-down modal-dialog-centered">
      <div class="modal-content scrollbar-hide">
        <div class="directory-body">
          <div class="directory-header">
            <div></div>
            <button class="btn-close btn-close-white" type="button" data-bs-dismiss="modal" aria-label="关闭">
            </button>
          </div>

          <label class="directory-search">
            <i class="bi bi-search"></i>
            <input v-model="communityDirectorySearchKey" type="text"
              maxlength="72"
              placeholder="搜索部落"
              autocomplete="off"
              aria-label="搜索部落"
              @keyup.enter="retrieveCommunityGrid"/>
          </label>

          <div class="directory-section-heading">
            <strong>已加入的部落</strong>
          </div>

          <div class="community-grid">
            <router-link :to="`/${community.handle}`" @click="closeModal" v-for="community in communityDirectory.records" :key="community.id" class="text-decoration-none community-card-wrp">
              <div class="community-card">
                <div class="community-avatar">
                  <img :src="community.avatar || oasisNavStore.oasisAvatarDefault" :alt="community.title" @error.once="handleAvatarError" />
                </div>
                <span class="community-name">{{ community.title }}</span>
                <span class="community-category">{{ community.subtitle }}</span>
                <span class="community-metadata">
                  <span>{{ formatCmpctNumber(community.membership) }} 位成员</span>
                  <span class="unread-state">{{ explainOasisMark(community.mark) }}</span>
                </span>
              </div>
            </router-link>
          </div>


          <div  v-if="communityDirectory.records.length === 0" class="directory-empty-state">
            <div>
              <i class="bi bi-search fs-3"></i>
              <div class="mt-3 fw-semibold text-light">没有找到相关部落</div>
              <div class="small mt-1">换个关键词重试或点击「发现部落」加入</div>
            </div>
          </div>

          <footer class="directory-footer">
            <a href="/rainbow/discovery-oasis">
              <button class="discovery-link" type="button">
                <span class="discovery-icon"><i class="bi bi-plus-lg"></i></span>
                <span>
                  <span class="d-block discovery-title">发现部落</span>
                  <span class="d-block discovery-description">
                    浏览并加入感兴趣的部落
                  </span>
                </span>
                <i class="bi bi-chevron-right ms-2"></i>
              </button>
            </a>
          </footer>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped lang="scss">

.community-directory{
  --surface-elevated: #1a1a1a;

  --text-primary: #ebecef;
  --text-muted: #747682;

  --accent-primary: #765bef;
}

.community-avatar {
    display: grid;
    width: 44px;
    height: 44px;
    place-items: center;
    border: 0;
    border-radius: 15px;
    position: relative;
    overflow: hidden;
    background: transparent;
}
.community-avatar img{
    
    padding: unset;
    width: 100%;
    height: 100%;
    margin: 0;
    position: relative;

}

.community-avatar {
    position: relative;
    color: #fff;
    font-size: 0.8rem;
    font-weight: 700;
    transition: 180ms ease;
}

.community-avatar:hover,
.community-avatar.is-selected {
    border-radius: 12px;
    transform: translateY(-1px);
}

.community-avatar.is-selected::before {
    position: absolute;
    left: -14px;
    width: 4px;
    height: 28px;
    border-radius: 0 5px 5px 0;
    background: #f3f3f6;
    content: "";
}


.modal-dialog {
    width: min(940px, calc(100vw - 32px));
    max-width: none;
}

.modal-content {
    max-height: calc(100vh - 56px);
    overflow-y: auto;
    border: 1px solid #383943;
    border-radius: 24px;
    background: var(--surface-elevated);
    box-shadow: 20px 24px 80px rgb(9 9 13 / 80%);

}

@media (width <=992px) {
    .modal-dialog {
        width: unset;
    }
    .modal-content{
        max-height: unset;
        border-radius: 0px;
    }
}


.directory-body {
    padding: clamp(24px, 3vw, 34px);
}

.directory-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    margin-bottom: 26px;
}

.directory-title {
    margin: 5px 0 0;
    font-size: clamp(1.625rem, 3vw, 1.875rem);
    font-weight: 700;
    letter-spacing: -0.035em;
}

.directory-description {
    margin: 8px 0 0;
    color: #858793;
    font-size: 0.8125rem;
}

.directory-search {
    display: flex;
    width: 100%;
    height: 48px;
    align-items: center;
    gap: 10px;
    padding: 0 14px;
    border: 1px solid #3a3b46;
    border-radius: 13px;
    color: #777986;
    background: #1e1f22;
}

.directory-search:focus-within {
    border-color: #6f59ce;
    box-shadow: 0 0 0 3px rgb(118 89 239 / 12%);
}

.directory-search input {
    min-width: 0;
    height: 100%;
    flex: 1;
    border: 0;
    outline: 0;
    color: var(--text-primary);
    background: transparent;
    font-size: 0.8125rem;
}

.directory-section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 26px 2px 13px;
    color: #dedfe4;
}

.directory-section-heading strong {
    font-size: 0.8125rem;
}

.directory-result-count {
    color: var(--text-muted);
    font-size: 0.6875rem;
}

.community-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
}
.community-card-wrp{
    display: flex;
    min-width: 0;
    min-height: 158px;
    flex-direction: column;
    align-items: stretch;
    transition: 180ms ease;
}

.community-card {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: stretch;
    padding: 16px;
    border: 1px solid #30313b;
    border-radius: 17px;
    color: inherit;
    background: #2e2e2e9d;
    text-align: left;
    height: 100%; 
}

.community-card:hover {
    border-color: #6651bf;
    background: #272630;
    transform: translateY(-2px);
}

.community-card.is-selected {
    border-color: #6651bf;
    background: linear-gradient(145deg, #292735, #22232b);
    box-shadow: inset 0 0 0 1px var(--accent-primary);
}

.community-card .community-avatar {
    width: 46px;
    height: 46px;
    border-radius: 14px;
}

.community-name {
    margin: 14px 0 0;
    overflow: hidden;
    font-size: 0.9375rem;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #f3f3f6;
}

.community-category {
    margin-top: 4px;
    color: #858793;
    font-size: 0.6875rem;
    word-break: break-all;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
}

.community-metadata {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
    padding-top: 12px;
    color: #71737f;
    font-size: 0.625rem;
}

.unread-state {
    display: flex;
    align-items: center;
    gap: 4px;
    color: #9a88eb;
}

.unread-state::before {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #8066ed;
    box-shadow: 0 0 7px #8066ed;
    content: "";
}

.directory-footer {
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid #2c2d36;
}

.discovery-link {
    display: inline-flex;
    align-items: center;
    gap: 11px;
    padding: 6px 9px 6px 6px;
    border: 0;
    border-radius: 13px;
    color: #747682;
    background: transparent;
    text-align: left;
}

.discovery-link:hover {
    color: #a0a2ac;
    background: #22232b;
}

.discovery-icon {
    display: grid;
    width: 38px;
    height: 38px;
    place-items: center;
    border: 1px dashed #6653b6;
    border-radius: 13px;
    color: #9d8af2;
    background: #2b2740;
}

.discovery-title {
    color: #dedfe4;
    font-size: 0.75rem;
    font-weight: 700;
}

.discovery-description {
    color: #747682;
    font-size: 0.625rem;
}

.directory-empty-state {
    min-height: 240px;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
    text-align: center;
    display: flex;
}

@media (max-width: 1080px) {

    .community-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }

}

@media (max-width: 800px) {

    .community-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 520px) {
    .community-grid {
        grid-template-columns: 1fr;
    }

    .community-card {
        min-height: 118px;
        padding: 14px;
    }
    .directory-body {
        padding: clamp(12px, 3vw, 34px);
    }
}

</style>
