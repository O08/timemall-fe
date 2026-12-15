<script setup lang="ts">
import { Modal } from 'bootstrap';
import axios from 'axios';
import { computed, onBeforeUnmount, onMounted, useId, ref, watch } from 'vue';
import { oasisApi } from '../api/oasis.api';
import { useAlert } from '../composables/useAlert';
import type { ApiResponse } from '../types/user.types';
import { useUserStore } from '../stores/user.store';

 const userStore = useUserStore();


interface OasisItem {
  id: string;
  title: string;
}

interface CreatedOasesResponse extends ApiResponse {
  joined?: { records?: OasisItem[] };
}

const props = defineProps<{ brandId: string }>();
const visible = defineModel<boolean>({ default: false });

const { showAlert } = useAlert();
const modalElement = ref<HTMLElement | null>(null);
const oases = ref<OasisItem[]>([]);
const searchQuery = ref('');
const selectedOasisId = ref('');
const isLoading = ref(false);
const isInviting = ref(false);
let modal: Modal | null = null;
let loadRequestId = 0;
const modalId = useId();

const filteredOases = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase();
  return query
    ? oases.value.filter((oasis) => oasis.title.toLocaleLowerCase().includes(query))
    : oases.value;
});

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

async function loadOases(): Promise<void> {

  const inviterBrandId  = userStore.brandId;
  if (!inviterBrandId || isLoading.value) return;

  const currentReqId = ++loadRequestId;
  isLoading.value = true;
  try {
    const { data } = await oasisApi.getCreatedOases(inviterBrandId);
    if (currentReqId !== loadRequestId) return;

    const response = data as CreatedOasesResponse;
    if (response.code !== 200 || !response.joined) {
      throw new Error(response.message || '加载部落列表失败');
    }
    oases.value = response.joined.records || [];
  } catch (error) {
    if (currentReqId === loadRequestId) {
      console.error('加载可邀请部落失败:', error);
      await showAlert(`加载部落列表失败：${getErrorMessage(error)}`);
    }
  } finally {
    if (currentReqId === loadRequestId) {
      isLoading.value = false;
    }
  }
}

async function inviteBrand(): Promise<void> {
  if (!props.brandId || !selectedOasisId.value || isInviting.value) return;

  isInviting.value = true;
  try {
    const { data } = await oasisApi.inviteBrand(props.brandId, selectedOasisId.value);
    if (data.code !== 200) {
      throw new Error(data.message || '邀请发送失败');
    }
    visible.value = false;
    await showAlert('已发送邀请');
  } catch (error) {
    console.error('发送部落邀请失败:', error);
    await showAlert(`发送邀请失败：${getErrorMessage(error)}`);
  } finally {
    isInviting.value = false;
  }
}

function handleHidden(): void {
  loadRequestId += 1; // 作废未完成的列表请求
  isLoading.value = false;
  selectedOasisId.value = '';
  searchQuery.value = '';
  visible.value = false;
}

// 切换目标品牌时清空旧数据
watch(() => props.brandId, () => {
  oases.value = [];
});

watch(visible, (isOpen) => {
  if (isOpen) {
    modal?.show();
    void loadOases();
  } else {
    modal?.hide();
  }
});

onMounted(() => {
  if (!modalElement.value) return;
  modal = new Modal(modalElement.value, { backdrop: 'static' });
  modalElement.value.addEventListener('hidden.bs.modal', handleHidden);
  if (visible.value) {
    modal.show();
    void loadOases();
  }
});

onBeforeUnmount(() => {
  modalElement.value?.removeEventListener('hidden.bs.modal', handleHidden);
  modal?.dispose();
  modal = null;
});
</script>
<template>
  <div ref="modalElement" class="modal fade invite-modal"  tabindex="-1" :aria-labelledby="`${modalId}-label`" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content invite-modal-content">
        <div class="modal-header">
          <h2 :id="`${modalId}-label`" class="modal-title fs-6">邀请加入部落</h2>
          <button type="button" class="btn-close btn-close-white" aria-label="关闭" :disabled="isInviting" @click="visible = false"></button>
        </div>

        <div class="modal-body">
          <input v-model="searchQuery" class="form-control invite-search-input mb-3" type="search" placeholder="搜索部落..." aria-label="搜索部落"/>

          <ul class="list-group">
            <li v-for="oasis in filteredOases" :key="oasis.id" class="list-group-item">
              <div class="form-check">
                <input
                  :id="`${modalId}-oasis-${oasis.id}`"
                  v-model="selectedOasisId"
                  class="form-check-input"
                  :value="oasis.id"
                  type="radio"
                  :name="`${modalId}-oases`"/>
                <label class="form-check-label" :for="`${modalId}-oasis-${oasis.id}`">
                  {{ oasis.title }}
                </label>
              </div>
            </li>
          </ul>

          <div v-if="!isLoading && filteredOases.length === 0" class="empty-friend-state">
            <i class="bi bi-search-geo empty-icon" aria-hidden="true"></i>
            <div class="empty-search-title">
              未找到相关的数据
            </div>
            <div class="empty-search-desc">
              <template v-if="oases.length === 0">你还没有创建或加入可发起邀请的部落。</template>
              <template v-else>
                没有找到匹配的部落。请检查拼写是否正确，或尝试<strong>调整关键词再搜索</strong>。
              </template>
            </div>
          </div>
        </div>

        <div class="modal-footer d-flex justify-content-between">
          <button type="button" class="btn btn-action-cancel" :disabled="isInviting" @click="visible = false">
            关闭
          </button>
          <button type="button" class="btn btn-action-submit"
            :disabled="!selectedOasisId || isInviting"
            @click="inviteBrand">
            {{ isInviting ? '发送中...' : '发出邀请' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped lang="scss">
.invite-modal-content {
  color: #f2f3f5;
  word-spacing: 0.5px;
  max-height: 500px;
  min-height: 380px;
  overflow: hidden;
  border-radius: 12px;
  background-color: #313338;
  box-shadow: 0 24px 64px rgb(0 0 0 / 60%);

  .modal-header {
    padding: 24px 24px 12px;
    border: 0;
  }

  .modal-title {
    color: #fff;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.3px;
  }

  .modal-footer {
    padding: 16px 24px 24px;
    border: 0;
    background: transparent;
  }

  .btn-close {
    padding: 6px;
    border: 0;
    background: none;
    box-shadow: none;
    transition: color 0.15s ease, transform 0.1s ease;

    &:hover {
      transform: scale(1.05);
    }
  }

  .form-control {
    padding: 10px 14px;
    color: #dbdee1;
    font-size: 14px;
    background-color: #1e1f22 !important;
    border: 1px solid transparent !important;
    border-radius: 4px !important;
    transition: border-color 0.2s ease;

    &::placeholder {
      color: #72767d;
      font-size: 13.5px;
      opacity: 1;
    }

    &:focus {
      border-color: #5865f2 !important;
      box-shadow: none !important;
    }
  }

  .list-group {
    --bs-list-group-bg: transparent;
    --bs-list-group-color: #b5bac1;
    --bs-list-group-border-color: transparent;
  }

  .list-group-item {
    margin-bottom: 4px;
    background-color: #2b2d31;
    border-radius: 5px;

    &:hover {
      background-color: #36383f;
    }
  }

  .form-check{
    font-size: 12px;
    margin-bottom: 0;
    min-height: unset;
  }
  .form-check-input {
    outline: unset;
    box-shadow: none;
    background-color: #0000;
    border-width: 3px;

    &:checked {
      background-color: #5865f2;
      border-color: #5865f2;
    }
  }

  label {
    word-break: break-all;
  }

  .empty-friend-state {
    display: flex;
    min-height: 180px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px;
    text-align: center;
    background-color: #2b2d31;
    border: 1px dashed #4e5058;
    border-radius: 6px;
  }

  .empty-icon {
    margin-bottom: 12px;
    color: #4e5058;
    font-size: 48px;
  }

  .empty-search-title {
    margin-bottom: 8px;
    color: #dbdee1;
    font-size: 14px;
    font-weight: 500;
  }

  .empty-search-desc {
    max-width: 260px;
    color: #949ba4;
    font-size: 12px;
    line-height: 1.6;
  }
}

.invite-status {
  display: flex;
  min-height: 180px;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: #949ba4;
  text-align: center;
  background-color: #2b2d31;
  border: 1px dashed #4e5058;
  border-radius: 6px;
}
</style>
