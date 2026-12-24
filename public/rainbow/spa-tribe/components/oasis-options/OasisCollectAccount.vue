<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import { Modal } from 'bootstrap';
import { oasisApi } from '../../../shared/api/oasis.api';
import { useAlert } from '../../../shared/composables/useAlert';
import { transformInputNumberAsPositive } from '../../../shared/utils/common.util';

const props = defineProps<{
  oasis_id: string;
  current_user_brand_id?: string;
}>();

const { showAlert } = useAlert();
const modalElement = ref<HTMLElement | null>(null);
let modalInstance: Modal | null = null;

const oasisDrawable = ref<number>(0);
const point = ref<number>(0);
const collectAccountAmount = ref<string | number>('');
const submitting = ref(false);
const modalInsId = useId();

const canCollect = computed(() => {
  const val = Number(collectAccountAmount.value);
  return val > 0 && oasisDrawable.value >= 10 * val && point.value >= val && !submitting.value;
});

async function retrieveData(): Promise<void> {
  const [finRes, pointRes] = await Promise.all([
    oasisApi.retrieveOasisFinInfo(props.oasis_id),
    oasisApi.getBrandPointInOasis(props.oasis_id, props.current_user_brand_id || '')
  ]);

  if (finRes.data.code === 200) {
    oasisDrawable.value = finRes.data.billboard.drawable;
  }
  if (pointRes.data.code === 200) {
    point.value = Number(pointRes.data.point || 0);
  }
}

async function submitCollect(): Promise<void> {
  if (!canCollect.value) return;
  submitting.value = true;
  try {
    const response = await oasisApi.collectAccount(collectAccountAmount.value, props.oasis_id);
    if (response.data.code === 200) {
      collectAccountAmount.value = '';
      showAlert('收账成功');
      modalInstance?.hide();
    } else {
      showAlert(response.data.message);
    }
  } finally {
    submitting.value = false;
  }
}

async function openModal(): Promise<void> {
  collectAccountAmount.value = '';
  await retrieveData();
  modalInstance?.show();
}

onMounted(() => {
  if (modalElement.value) modalInstance = new Modal(modalElement.value);
});

onBeforeUnmount(() => {
  modalInstance?.dispose();
});

defineExpose({ openModal });
</script>

<template>
  <div class="modal-container">
    <div ref="modalElement" class="modal fade" data-bs-backdrop="static" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content text-color-dark">
          <div class="modal-header">
            <h1 class="modal-title">收账</h1>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body d-flex justify-content-center">
            <form>
              <div class="mt-3">
                <label :for="`${modalInsId}-collectOasisBalance`" class="form-label">部落余额</label>
                <input :id="`${modalInsId}-collectOasisBalance`" :value="oasisDrawable" type="text" class="form-control" disabled />
              </div>
              <div class="mt-3">
                <label :for="`${modalInsId}-collectPoint`" class="form-label">累计贡献</label>
                <input :id="`${modalInsId}-collectPoint`" :value="point" type="text" class="form-control" disabled />
              </div>
              <div class="mt-3">
                <label :for="`${modalInsId}-collectAmountInput`" class="form-label">收账金额</label>
                <input
                  :id="`${modalInsId}-collectAmountInput`"
                  v-model="collectAccountAmount"
                  placeholder="请输入收账金额"
                  min="1"
                  max="50000"
                  step="1"
                  type="text"
                  class="form-control inputTextUi"
                  @input="transformInputNumberAsPositive($event)" autocomplete="off"/>
              </div>
              <div class="help-text ms-1 mt-1">
                <i class="bi bi-question-circle"></i>
                <span class="ms-1">规则：每日只能收账一次,收账金额最大为部落余额的10%</span>
              </div>
            </form>
          </div>
          <div class="modal-footer btn-light">
            <button type="button" class="btn btn-action-cancel" data-bs-dismiss="modal">
              取消
            </button>
            <button type="button" class="btn btn-action-submit"
              :disabled="!canCollect"
              @click="submitCollect">
              收账
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.modal-content {
  color: rgb(97, 102, 109);
  word-spacing: .5px;
  background-color: #1a1a1a;
  border-radius: 10px;
  box-shadow: rgb(109, 117, 122) 0px 0px 10px;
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
.modal-header{
  border-color: #2f2f2f;
} 
.modal-title{
  font-size: 16px;
  line-height: 20px;
  font-weight: 600;
}
.modal-footer{
  border: none;
  background-color: #4e50584d;
  justify-content: space-between;
}
.form-control:disabled{
  background-color: #4e50584d;
  border: none;
  color: #dbdee1;
}
.form-label {
  letter-spacing: .5px;
  font-size: 12px;
  font-weight: 600;
  color: #b5bac1!important;
}
.inputTextUi{
  background-color: rgba(147, 115, 238, 0.04);
  color: #3498db;
  font-weight: bold;
  font-size: 13px;
  border: 2px solid #de97f6ac;
  outline: none;
  box-shadow: none;
  -moz-appearance: textfield;
  appearance: none;
}
.inputTextUi:-moz-placeholder, /* Firefox 18- */
.inputTextUi::-moz-placeholder, /* Firefox 19+ */
.inputTextUi:-ms-input-placeholder, /* IE 10+ */
.inputTextUi::-webkit-input-placeholder, /* Webkit based */
.inputTextUi::placeholder{
  color: #de97f6ac;
}
.modal-body form {
  width: 100%;
}
.help-text{
  font-size: 12px;
}
</style>
