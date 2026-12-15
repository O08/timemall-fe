<script setup lang="ts">
import { createPopup } from '@picmo/popup-picker';
import { Modal } from 'bootstrap';
import emojiData from 'emojibase-data/zh/data.json';
import emojiMessages from 'emojibase-data/zh/messages.json';
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useAlert } from '../../shared/composables/useAlert';
import { vThrottleClick } from '../../shared/directives/throttleClick';

const props = defineProps<{
  isSending: boolean;
  isUploadingAttachment: boolean;
  sendText: (message: string) => Promise<boolean>;
  sendImage: (file: File) => Promise<boolean>;
  sendAttachment: (file: File) => Promise<boolean>;
  validateImageFile: (file: File) => string[];
  validateImageDimensions: (width: number, height: number) => string | null;
  validateAttachmentFile: (file: File) => string[];
}>();

const emit = defineEmits<{
  (event: 'sent'): void;
}>();

const { showAlert } = useAlert();
const inputElement = ref<HTMLTextAreaElement | null>(null);
const emojiButton = ref<HTMLButtonElement | null>(null);
const imageInput = ref<HTMLInputElement | null>(null);
const attachmentInput = ref<HTMLInputElement | null>(null);
const imageModalElement = ref<HTMLElement | null>(null);
const attachmentModalElement = ref<HTMLElement | null>(null);
const draft = ref('');
const imageErrors = ref<string[]>([]);
const attachmentErrors = ref<string[]>([]);
const selectedImage = ref<File | null>(null);
const selectedAttachment = ref<File | null>(null);
const imagePreviewUrl = ref('');

let imageModal: Modal | null = null;
let attachmentModal: Modal | null = null;
let emojiPicker: ReturnType<typeof createPopup> | null = null;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function autoGrowInput(): void {
  const element = inputElement.value;
  if (!element) {
    return;
  }
  element.style.height = 'auto';
  element.style.height = `${Math.min(element.scrollHeight, 400)}px`;
}

async function sendTextMessage(): Promise<void> {
  const message = draft.value.trim();
  if (!message || props.isSending) {
    return;
  }

  try {
    const sent = await props.sendText(draft.value);
    if (!sent) {
      return;
    }
    draft.value = '';
    if (inputElement.value) {
      inputElement.value.style.height = '32px';
    }
    emit('sent');
  } catch (error) {
    await showAlert(`消息发送失败：${getErrorMessage(error)}`);
  }
}

function handleEmojiSelect(selection: { emoji: string }): void {
  const input = inputElement.value;
  if (!input) {
    draft.value += selection.emoji;
    return;
  }

  const start = input.selectionStart;
  const end = input.selectionEnd;
  draft.value = `${draft.value.slice(0, start)}${selection.emoji}${draft.value.slice(end)}`;
  void nextTick(() => {
    input.focus();
    input.setSelectionRange(start + selection.emoji.length, start + selection.emoji.length);
    autoGrowInput();
  });
}

function toggleEmojiPicker(): void {
  void emojiPicker?.toggle();
}

function handleImageSelection(event: Event): void {
  const input = event.currentTarget;
  const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
  imageErrors.value = [];
  selectedImage.value = null;
  if (!file) {
    return;
  }

  imageErrors.value = props.validateImageFile(file);
  if (imageErrors.value.length > 0) {
    imageModal?.show();
    return;
  }

  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    const dimensionsError = props.validateImageDimensions(image.width, image.height);
    if (dimensionsError) {
      imageErrors.value = [dimensionsError];
      URL.revokeObjectURL(url);
    } else {
      selectedImage.value = file;
      imagePreviewUrl.value = url;
    }
    imageModal?.show();
  };
  image.onerror = () => {
    imageErrors.value = ['无法读取所选图片，请重新选择。'];
    URL.revokeObjectURL(url);
    imageModal?.show();
  };
  image.src = url;
}

function resetImageSelection(): void {
  imageModal?.hide();
  selectedImage.value = null;
  imageErrors.value = [];
  if (imagePreviewUrl.value) {
    URL.revokeObjectURL(imagePreviewUrl.value);
    imagePreviewUrl.value = '';
  }
  if (imageInput.value) {
    imageInput.value.value = '';
  }
}

async function sendImageMessage(): Promise<void> {
  if (!selectedImage.value || imageErrors.value.length > 0 || props.isSending) {
    return;
  }
  try {
    const sent = await props.sendImage(selectedImage.value);
    if (!sent) {
      return;
    }
    resetImageSelection();
    emit('sent');
  } catch (error) {
    await showAlert(`图片发送失败：${getErrorMessage(error)}`);
  }
}

function handleAttachmentSelection(event: Event): void {
  const input = event.currentTarget;
  const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
  attachmentErrors.value = [];
  selectedAttachment.value = null;
  if (!file) {
    return;
  }
  attachmentErrors.value = props.validateAttachmentFile(file);
  if (attachmentErrors.value.length === 0) {
    selectedAttachment.value = file;
  }
  attachmentModal?.show();
}

function resetAttachmentSelection(): void {
  attachmentModal?.hide();
  selectedAttachment.value = null;
  attachmentErrors.value = [];
  if (attachmentInput.value) {
    attachmentInput.value.value = '';
  }
}

async function sendAttachment(): Promise<void> {
  if (!selectedAttachment.value || attachmentErrors.value.length > 0 || props.isUploadingAttachment) {
    return;
  }
  try {
    const sent = await props.sendAttachment(selectedAttachment.value);
    if (!sent) {
      return;
    }
    resetAttachmentSelection();
    emit('sent');
  } catch (error) {
    await showAlert(`文件发送失败：${getErrorMessage(error)}`);
  }
}

onMounted(() => {
  imageModal = imageModalElement.value ? new Modal(imageModalElement.value, { backdrop: 'static' }) : null;
  attachmentModal = attachmentModalElement.value
    ? new Modal(attachmentModalElement.value, { backdrop: 'static' })
    : null;

  if (emojiButton.value) {
    emojiPicker = createPopup(
      { emojiData, messages: emojiMessages as never, locale: 'zh', theme: 'dark' },
      {
        referenceElement: emojiButton.value,
        triggerElement: emojiButton.value,
        position: 'bottom-start',
        showCloseButton: false
      }
    );
    emojiPicker.addEventListener('emoji:select', handleEmojiSelect);
  }
});

onBeforeUnmount(() => {
  void emojiPicker?.destroy();
  imageModal?.dispose();
  attachmentModal?.dispose();
  if (imagePreviewUrl.value) {
    URL.revokeObjectURL(imagePreviewUrl.value);
  }
});
</script>

<template>
  <div class="chat-input-wrapper">
    <div class="input-wrapper">
      <textarea
        ref="inputElement"
        v-model="draft"
        class="chat-input"
        placeholder="在这输入消息..."
        rows="1"
        maxlength="2048"
        @input="autoGrowInput"></textarea>
    </div>
    <div class="chat-action-wrapper">
      <div class="chat-action-option">
        <label class="chat-attachment-btn chat-btn-container" title="发送文件">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" class="feather feather-paperclip" viewBox="0 0 24 24">
						<defs></defs>
						<path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"></path>
					</svg>
          <input ref="attachmentInput" type="file" class="input-file" @change="handleAttachmentSelection" />
        </label>
        <div class="selection-outer ms-2 chat-btn-container">
          <button
            ref="emojiButton"
            type="button"
            class="emoji-btn"
            aria-label="表情"
            @click="toggleEmojiPicker">
            <i class="bi bi-emoji-smile"></i>
          </button>
        </div>
        <label class="img-btn ms-2 chat-btn-container" title="发送图片">
          <i class="bi bi-image chat-image-btn" aria-hidden="true"></i>
          <input
            ref="imageInput"
            type="file"
            class="input-file"
            accept=".jpg,.jpeg,.png"
            @change="handleImageSelection"/>
        </label>
      </div>
      <button type="button" class="chat-send-btn" :disabled="isSending || !draft.trim()" v-throttle-click="sendTextMessage">
        {{ isSending ? '发送中...' : '发送' }}
      </button>
    </div>
  </div>

  <div ref="imageModalElement" class="modal fade private-chat-image-modal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0">
        <div class="modal-body p-3 pb-2">
          <div v-if="imageErrors.length === 0 && imagePreviewUrl" class="gallery-preview-zone">
            <img :src="imagePreviewUrl" alt="待发送图片预览" />
          </div>
          <div v-if="imageErrors.length > 0" class="w-100 py-1">
            <div style="font-size: 13px; color: #949ba4;" class="mb-2 fw-medium">文件不符合要求，提示信息：</div>
            <div class="error-terminal p-3">
              <div v-for="(error, index) in imageErrors" :key="error" class="mb-1 text-start">
                [!] {{ error }}
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer d-flex justify-content-between">
          <button type="button" class="btn btn-action-cancel" @click="resetImageSelection">取消</button>
          <button
            type="button"
            class="btn btn-action-submit"
            :disabled="!selectedImage || imageErrors.length > 0 || isSending"
            v-throttle-click="sendImageMessage">
            {{ isSending ? '发送中...' : '确认发送' }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <div ref="attachmentModalElement" class="modal fade private-chat-attachment-modal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" style="max-width: 460px">
      <div class="modal-content border-0">
        <div class="modal-header modal-header-immersive justify-content-between align-items-center">
          <h2 class="modal-title">文件信息</h2>
          <button type="button" class="btn-close btn-close-white" aria-label="关闭" @click="resetAttachmentSelection"></button>
        </div>
        <div class="modal-body px-4 py-2">
          <div v-if="selectedAttachment && attachmentErrors.length === 0" class="file-info-container-card">
            <i class="bi bi-file-earmark-zip-fill" aria-hidden="true"></i>
            <span>{{ selectedAttachment.name }}</span>
          </div>
          <div v-if="attachmentErrors.length > 0" class="w-100 py-1">
            <div style="font-size: 13px; color: #949ba4;" class="mb-2 fw-medium">文件不符合要求，提示信息：</div>
            <div class="error-terminal p-3">
              <div v-for="(error, index) in attachmentErrors" :key="error" class="mb-1 text-start">
                [!] {{ error }}
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer modal-footer-minimal d-flex justify-content-between">
          <button type="button" class="btn btn-action-cancel" @click="resetAttachmentSelection">取消</button>
          <button
            type="button"
            class="btn btn-action-submit"
            :disabled="!selectedAttachment || attachmentErrors.length > 0 || isUploadingAttachment"
            v-throttle-click="sendAttachment">
            {{ isUploadingAttachment ? '正在上传...' : '确认发送' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.private-chat-image-modal {
  .modal-dialog {
    max-width: 480px !important;
    transition: max-width 0.2s cubic-bezier(0.165, 0.84, 0.44, 1);
  }

  .modal-content {
    overflow: hidden;
    border: 1px solid #1f2023 !important;
    border-radius: 8px !important;
    background-color: #313338 !important;
    box-shadow: 0 24px 64px rgb(0 0 0 / 55%) !important;
    color: #f2f3f5;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }

  .modal-footer {
    border: 0;
  }

  .gallery-preview-zone {
    display: flex;
    width: 100%;
    min-height: 140px;
    max-height: 440px;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    padding: 12px !important;
    border: 1px solid #2b2d31;
    border-radius: 6px;
    background-color: #1e1f22 !important;

    img {
      width: auto;
      height: auto;
      max-width: 100%;
      max-height: 416px;
      border-radius: 4px;
      object-fit: contain;
      transition: transform 0.2s ease-out;

      &:hover {
        transform: scale(1.01);
      }
    }
  }

  .error-terminal {
    max-height: 180px;
    overflow-y: auto;
    border: 1px solid #da373c !important;
    border-radius: 4px;
    background-color: #1e1f22 !important;
    color: #f23f43;
    font-family: Consolas, Monaco, monospace;
    font-size: 13px;
    word-break: break-all;
  }
}

.private-chat-attachment-modal {
  .modal-content {
    overflow: hidden;
    border-radius: 12px !important;
    background-color: #313338 !important;
    box-shadow: 0 24px 64px rgb(0 0 0 / 60%) !important;
    color: #f2f3f5;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }

  .modal-header-immersive {
    padding: 24px 24px 12px !important;
    border: 0 !important;

    .modal-title {
      color: #fff;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 0.3px;
    }
  }

  .btn-close {
    padding: 6px;
    border: 0 !important;
    background: none !important;
    color: #949ba4;
    cursor: pointer;
    transition: color 0.15s ease, transform 0.1s ease;

    &:hover {
      transform: scale(1.05);
      color: #fff;
    }
  }

  .file-info-container-card {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 12px;
    padding: 20px 16px;
    border: 1px solid #3f4248 !important;
    border-radius: 6px;
    background-color: #1e1f22 !important;

    .bi-file-earmark-zip-fill {
      flex-shrink: 0;
      color: #e67e22 !important;
      font-size: 24px;
    }

    span {
      min-width: 0;
      overflow: hidden;
      color: #dbdee1;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .error-terminal {
    border: 1px solid #da373c;
    border-radius: 6px;
    background-color: #1e1f22;
    color: #f23f43;
    font-family: Consolas, Monaco, monospace;
    font-size: 13px;
    word-break: break-all;
  }

  .modal-footer-minimal {
    padding: 16px 24px 24px !important;
    border: 0 !important;
    background-color: transparent !important;
  }
}
@media (max-width: 576px) {

  .chat-send-btn {
    margin-top: unset; 
    margin-bottom: unset; 
  }
  .chat-action-wrapper{
    display: flex;
  }
  .chat-input-wrapper{
    height: unset;
  }
}
</style>
