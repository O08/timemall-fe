<script setup lang="ts">
import { Modal } from 'bootstrap';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{
  modelValue: boolean;
  friendName: string;
  isClearing: boolean;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', visible: boolean): void;
  (event: 'confirm'): void;
  (event: 'hidden'): void;
}>();

const modalElement = ref<HTMLElement | null>(null);
let modal: Modal | null = null;

function handleHidden(): void {
  emit('update:modelValue', false);
  emit('hidden');
}

function closeModal(): void {
  if (!props.isClearing) {
    modal?.hide();
  }
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      modal?.show();
    } else {
      modal?.hide();
    }
  }
);

onMounted(() => {
  if (!modalElement.value) {
    return;
  }
  modal = new Modal(modalElement.value, { backdrop: 'static', keyboard: false });
  modalElement.value.addEventListener('hidden.bs.modal', handleHidden);
  if (props.modelValue) {
    modal.show();
  }
});

onBeforeUnmount(() => {
  modalElement.value?.removeEventListener('hidden.bs.modal', handleHidden);
  modal?.hide();
  modal?.dispose();
  modal = null;
});
</script>

<template>
  <div
    ref="modalElement"
    class="modal fade"
    tabindex="-1"
    aria-labelledby="clearConversationTitle"
    aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered" style="max-width: 280px;">
      <div class="modal-content clear-conversation-modal">
        <div class="modal-header modal-header-immersive">
          <h2 id="clearConversationTitle" class="modal-title">清空聊天记录？</h2>
          <button
            type="button"
            class="btn-close btn-close-white"
            aria-label="关闭"
            :disabled="isClearing"
            @click="closeModal"></button>
        </div>
        <div class="modal-body" style="padding-top: 0;">
          将清空与 <strong style="word-break: break-all;">{{ friendName || '该联系人' }}</strong> 的所有聊天记录。此操作无法撤销。
        </div>
        <div class="modal-footer modal-footer-minimal">
          <button
            type="button"
            class="btn btn-action-cancel"
            :disabled="isClearing"
            @click="closeModal">
            取消
          </button>
          <button
            type="button"
            class="btn btn-action-remove"
            :disabled="isClearing"
            @click="emit('confirm')">
            {{ isClearing ? '正在清空...' : '清空记录' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.clear-conversation-modal {
  overflow: hidden;
  border: 0;
  border-radius: 12px;
  background: #313338;
  color: #f2f3f5;
  box-shadow: 0 24px 64px rgb(0 0 0 / 60%);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
.modal-dialog{
  margin-left: auto;
  margin-right: auto;
}
.clear-conversation-modal .modal-header-immersive {
  padding: 16px;
  border: 0;
}

.clear-conversation-modal .modal-title {
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.3px;
}

.clear-conversation-modal .modal-body {
  color: #b5bac1;
  line-height: 1.6;
  font-size: 13.5px;
}

.clear-conversation-modal .modal-body strong {
  color: #f2f3f5;
}

.clear-conversation-modal .modal-footer-minimal {
  padding: 12px;
  border: 0;
  background: transparent;
  justify-content: space-between;
}

.clear-conversation-modal .btn-close {
  padding: 6px;
  border: 0;
  background: none;
  transition: color 0.15s ease, transform 0.1s ease;
}

.clear-conversation-modal .btn-close:hover:not(:disabled) {
  transform: scale(1.05);
}
</style>
