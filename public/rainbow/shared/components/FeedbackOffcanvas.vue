<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { commonApi } from '../api/common.api';

import { useAlert } from '../composables/useAlert';
const { showAlert } = useAlert();

defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

const issue = ref('');
const contactInfo = ref('');
const attachmentFile = ref<File | null>(null);
const previewUrl = ref('');
const fileInputRef = ref<HTMLInputElement | null>(null);
const submitting = ref(false);



function closeDrawer(): void {
  emit('update:modelValue', false);
}

function handleFileChange(e: Event): void {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0] || null;
  if (!file) return;

  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
  attachmentFile.value = file;
  previewUrl.value = URL.createObjectURL(file);
}

function clearAttachment(e: Event): void {
  e.stopPropagation();
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = '';
  }
  attachmentFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
}

function resetForm(): void {
  issue.value = '';
  contactInfo.value = '';
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = '';
  }
  attachmentFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
}

async function handleSubmit(): Promise<void> {
  if (!issue.value.trim() || submitting.value) return;

  submitting.value = true;
  try {
    const { data } = await commonApi.submitFeedback(
      issue.value.trim(),
      contactInfo.value.trim(),
      attachmentFile.value
    );

    if (data.code == 200) {
      showAlert('您的反馈已提交成功，感谢反馈，我们承诺会快速处理您的反馈。祝愉快！');
      resetForm();
      closeDrawer();
    } 
    if(data.code !== 200) {
      showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${data.message || '未知错误'}`);
    }
  } catch (error) {
    showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${error}`);
  } finally {
    submitting.value = false;
  }
}

onBeforeUnmount(() => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
});
</script>

<template>


  <!-- 遮罩层 -->
  <div v-if="modelValue" class="offcanvas-backdrop fade show" @click="closeDrawer"></div>

  <!-- 右侧反馈抽屉 -->
  <div v-if="modelValue"  id="section_feedback_offcanvas" class="offcanvas offcanvas-end show" tabindex="-1" style="visibility: visible; background-color: #141414">
    <div class="offcanvas-header border-0 border-secondary">
      <h5 class="offcanvas-title">发送反馈到小蔚</h5>
      <button type="button" class="btn-close"  aria-label="Close" @click="closeDrawer"></button>
    </div>

    <div class="offcanvas-body">
      <form @submit.prevent="handleSubmit">
        <div class="mb-3">
          <label class="form-label">您遇到的具体问题是什么 (必填, 300字以内)</label>
          <textarea  v-model="issue"  class="form-control" rows="8" maxlength="300" required placeholder="请详细描述您遇到的问题或建议...">
          </textarea>
        </div>

        <div class="mb-3">
          <label class="form-label">附件 (选填)</label>
          <div class="dropzone-wrapper feedback-attachment-upload-container">
            <div v-if="!previewUrl" class="dropzone-desc">
              <i class="bi bi-cloud-arrow-up fs-3 d-block mb-1"></i>
              <span>选择或拖拽图片到此处</span>
            </div>
            <img v-show="previewUrl" :src="previewUrl" alt="attachment preview"/>
            <input ref="fileInputRef" type="file"  accept="image/jpg, image/png, image/jpeg" class="dropzone"  @change="handleFileChange"/>
            <button v-if="previewUrl" type="button" class="btn btn-sm btn-dark position-absolute top-0 end-0 m-2 z-2 opacity-75" title="清除图片"  @click="clearAttachment">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>

        <div class="mb-4">
          <label class="form-label">您的联系方式 (选填)</label>
          <input v-model="contactInfo" type="text"  class="form-control" placeholder="邮箱 / 手机号"/>
        </div>

        <button type="submit" class="btn btn-action-submit w-100" :disabled="!issue.trim() || submitting">
          {{ submitting ? '提交中...' : '提交' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped lang="scss">
#section_feedback_offcanvas {
  .offcanvas-title {
    color: #fdfdfd;
  }

  .form-label {
    display: block;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #b5bac1;
    margin-bottom: 6px;
  }

  .form-control {
    background-color: #1e1f22 !important;
    border: 1px solid transparent !important;
    border-radius: 4px !important;
    color: #dbdee1 !important;
    font-size: 14px;
    padding: 10px 14px !important;
    transition: border-color 0.2s ease;

    &::placeholder {
      color: #72767d !important;
      opacity: 1;
      font-size: 13.5px;
    }

    &:focus {
      border-color: #5865f2 !important;
      box-shadow: none !important;
    }
  }

  textarea.form-control {
    resize: none;
    line-height: 1.6;
  }

  .dropzone-wrapper {
    border: 2px dashed #91b0b3;
    color: #92b0b3;
    position: relative;
    border-radius: 4px;
    overflow: hidden;
  }

  .feedback-attachment-upload-container {
    height: 204px;

    img {
      width: 100%;
      height: 200px;
      object-fit: cover;
      display: block;
    }
  }

  .dropzone-desc {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 13px;
    pointer-events: none;
  }

  .dropzone,
  .dropzone:focus {
    outline: none !important;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    cursor: pointer;
    opacity: 0;
    z-index: 1;
  }

  .btn-close {
    color: #fff;
    background-color: #343434;
    border: none;
    border-radius: 50%;
    width: 32px;
    height: 32px;
    padding: 0;
    outline: none;
    box-shadow: none;
    --bs-btn-close-bg: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20fill%3D%22%23fff%22%20class%3D%22bi%20bi-x-circle%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20d%3D%22M8%2015A7%207%200%201%201%208%201a7%207%200%200%201%200%2014m0%201A8%208%200%201%200%208%200a8%208%200%200%200%200%2016%22%2F%3E%3Cpath%20d%3D%22M4.646%204.646a.5.5%200%200%201%20.708%200L8%207.293l2.646-2.647a.5.5%200%200%201%20.708.708L8.707%208l2.647%202.646a.5.5%200%200%201-.708.708L8%208.707l-2.646%202.647a.5.5%200%200%201-.708-.708L7.293%208%204.646%205.354a.5.5%200%200%201%200-.708%22%2F%3E%3C%2Fsvg%3E");
  }
}

</style>
