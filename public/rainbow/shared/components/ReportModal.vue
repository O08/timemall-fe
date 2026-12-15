<script setup lang="ts">
import { Modal } from 'bootstrap';
import { onBeforeUnmount, onMounted, ref, toRefs, useId, watch } from 'vue';
import { useReport } from '../composables/useReport';

const props = withDefaults(
  defineProps<{
    scene: string;
    sceneUrl: string;
    title?: string;
    codeType?: string;
    successMessage?: string;
  }>(),
  {
    title: '举报&投诉'
  }
);

const visible = defineModel<boolean>({ default: false });
const modalElement = ref<HTMLElement | null>(null);
const reportFileInput = ref<HTMLInputElement | null>(null);
const reportId = useId();
let modal: Modal | null = null;

const { scene, sceneUrl, codeType, successMessage } = toRefs(props);
const {
  reportOptions,
  isLoadingOptions,
  isSubmitting,
  reportForm,
  isValid,
  reset,
  loadIssueTypes,
  submit,
} = useReport({ scene, sceneUrl, codeType, successMessage, reportFileInput });

watch(visible, (isOpen) => {
  if (!modal) return;
  if (isOpen) {
    modal.show();
    void loadIssueTypes();
  } else {
    modal.hide();
  }
});

function onModalHidden(): void {
  visible.value = false;
  reset();
}

async function handleSubmit(): Promise<void> {
  if (await submit()) {
    visible.value = false;
  }
}

onMounted(() => {
  if (!modalElement.value) return;
  modal = new Modal(modalElement.value, { backdrop: 'static' });
  modalElement.value.addEventListener('hidden.bs.modal', onModalHidden);
  if (visible.value) {
    modal.show();
    void loadIssueTypes();
  }
});

onBeforeUnmount(() => {
  modalElement.value?.removeEventListener('hidden.bs.modal', onModalHidden);
  modal?.dispose();
  modal = null;
});
</script>

<template>
  <div ref="modalElement"  class="modal fade report-modal" tabindex="-1" :aria-labelledby="`${reportId}-title`" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content report-modal-content">
        <form class="report-form" @submit.prevent="handleSubmit">
          <div class="modal-header">
            <h2 :id="`${reportId}-title`" class="modal-title">{{ title }}</h2>
            <button type="button" class="btn-close" aria-label="关闭" :disabled="isSubmitting" @click="visible = false"></button>
          </div>

          <div class="modal-body">
            <div class="pt-3">
              <ul  class="list-group">
                <li v-for="option in reportOptions" :key="option.itemCode" class="list-group-item">
                  <div class="form-check">
                    <input
                      :id="`${reportId}-option-${option.itemCode}`"
                      v-model="reportForm.fraudType"
                      class="form-check-input"
                      :value="option.itemCode"
                      type="radio"
                      :name="`${reportId}-options`"/>
                    <label class="form-check-label" :for="`${reportId}-option-${option.itemCode}`">
                      {{ option.item }}
                    </label>
                  </div>
                </li>
              </ul>
            </div>

            <div class="py-3">
              <label :for="`${reportId}-description`" class="label-color field-label">
                详细描述（必填）
              </label>
              <div class="inputWrapper">
                <div class="inputMaxLength">
                  <textarea
                    :id="`${reportId}-description`"
                    v-model="reportForm.caseDesc"
                    class="textAreaDefault"
                    placeholder="填写具体违规内容和详细描述，更容易举报成功喔~"
                    maxlength="200"
                    rows="3"
                    autocorrect="off"></textarea>
                  <div class="maxLength" aria-live="polite">{{ 200 - reportForm.caseDesc.length }}</div>
                </div>
              </div>

              <label :for="`${reportId}-material`" class="label-color field-label">
                图片材料提交，支持jpg、png等格式（选填）
              </label>
              <input
                :id="`${reportId}-material`"
                ref="reportFileInput"
                class="form-control report-file-input only-show-bottom mb-3"
                type="file"
                accept="image/jpeg,image/png,image/jpg"/>
            </div>
          </div>

          <div class="modal-footer btn-light report-modal-footer">
            <button type="submit" class="btn"
              :class="isValid ? 'btn-primary' : 'btn-secondary'"
              :disabled="!isValid || isSubmitting">
              {{ isSubmitting ? '提交中...' : '提交' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>


<style scoped lang="scss">
.report-form {
  display: flex;
  width: 100%;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
}

.report-modal-content {
  color: rgb(97, 102, 109);
  word-spacing: 0.5px;
  background-color: #1a1a1a;
  border-radius: 10px;
  box-shadow: rgb(109, 117, 122) 0 0 10px;
  color-scheme: dark;
  max-height: 500px;

  .modal-header {
    border-color: #2f2f2f;
  }
  .modal-title{
    font-size: 16px;
  }

  .modal-footer {
    justify-content: flex-end;
    background-color: #4e50584d;
    border: none;
  }

  .btn-close{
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

  .list-group {
    --bs-list-group-bg: transparent;
    --bs-list-group-color: #b5bac1;
    --bs-list-group-border-color: transparent;
  }

  .list-group .list-group-item {
    margin-bottom: 4px;
    background-color: #2e2e2e9d;
    border-radius: 5px;
  }

  .list-group .list-group-item:hover {
    background-color: #343434;
  }

  .form-check-input {
    outline: unset;
    box-shadow: none;
    background-color: #0000;
    border-width: 3px;
  }

  .form-check-input:focus {
    border-color: #86b7fe;
    outline: 0;
  }

  .form-check-input:checked {
    background-color: #248045;
    border-color: #248045;
  }

  .field-label {
    margin-bottom: 8px;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.33333;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .label-color {
    color: #c4c9ce;
  }

  .inputWrapper {
    display: flex;
    flex-direction: column;
  }

  .inputMaxLength {
    position: relative;
  }
  .form-check {
    font-size: 13px;
    min-height: unset;
    margin-bottom: 0;
  }

  .textAreaDefault {
    box-sizing: border-box;
    width: 100%;
    height: 150px;
    padding: 10px 39px 10px 10px;
    color: #fff;
    font-size: 13px;
    background-color: #000;
    border: none;
    border-radius: 3px;
    outline: none;
    resize: vertical;
  
  }

  .textAreaDefault::placeholder {
    color: #888;
  }

  .maxLength {
    position: absolute;
    right: 14px;
    bottom: 12px;
    color: #949ba4;
    font-size: 12px;
    pointer-events: none;
  }

}

.report-file-input {
  color: #e0e0e0;
  background-color: #1e1e1e;
  border-color: #444;
  box-shadow: none;
  font-size: 12px;
}

.report-file-input::placeholder {
  color: #888;
}
.report-file-input::file-selector-button {
  color: #fff;
  background-color: #333;
  border: 1px solid #555;
}

.report-file-input:hover:not(:disabled)::file-selector-button,
.report-file-input::file-selector-button:hover {
  color: #fff;
  background-color: #444;
  border-color: #666;
}

.report-modal-content .modal-body {
  min-height: 0;
  overflow-y: auto;
}

.report-loading,
.report-empty {
  margin: 0;
  padding: 1rem 0;
  color: #b5bac1;
}

@media (width <= 767px) {
  .report-modal .modal-dialog {
    height: 100%;
    margin: 0;
  }

  .report-modal-content {
    height: 100%;
    max-height: unset;
  }
}
</style>
