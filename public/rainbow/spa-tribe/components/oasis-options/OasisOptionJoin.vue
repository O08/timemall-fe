<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { Modal } from 'bootstrap';
import type { OasisAnnounce } from '../../../shared/types/oasis.types';
import { oasisApi } from '../../../shared/api/oasis.api';
import { useAlert } from '../../../shared/composables/useAlert';


const props = defineProps<{
  oasis_id: string;
  oasis_announce: Partial<OasisAnnounce>;
}>();

const emit = defineEmits<{
  (e: 'follow-success'): void;
  (e: 'unfollow-success'): void;
}>();

const { showAlert } = useAlert();
const modalElement = ref<HTMLElement | null>(null);
let modalInstance: Modal | null = null;

const inputPrivateCode = ref('');
const submitting = ref(false);

function handleJoinError(code: number, message: string): void {
  switch (code) {
    case 40030:
      showAlert('部落已停止招新，加入失败！');
      break;
    case 40031:
      showAlert('邀请码校验不通过，加入失败！');
      break;
    case 40033:
      showAlert('已加入部落，请不要重复操作！');
      break;
    case 40009:
      showAlert('部落可容纳成员已达最大值，加入失败！');
      break;
    default:
      showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${message}`);
      break;
  }
}

async function followOasis(): Promise<void> {
  if (props.oasis_announce?.canAddMember === '0') return;

  if (props.oasis_announce?.canAddMember === '1' && props.oasis_announce?.forPrivate === '1') {
    inputPrivateCode.value = '';
    modalInstance?.show();
    return;
  }

  if (submitting.value) return;
  submitting.value = true;
  try {
    const response = await oasisApi.followOasis(props.oasis_id, '');
    if (response.data.code === 200) {
      emit('follow-success');
    } else {
      handleJoinError(response.data.code, response.data.message);
    }
  } finally {
    submitting.value = false;
  }
}

async function followPrivateOasis(): Promise<void> {
  if (!inputPrivateCode.value || submitting.value) return;
  submitting.value = true;
  try {
    const response = await oasisApi.followOasis(props.oasis_id, inputPrivateCode.value);
    if (response.data.code === 200) {
      emit('follow-success');
      modalInstance?.hide();
    } else {
      handleJoinError(response.data.code, response.data.message);
    }
  } finally {
    submitting.value = false;
  }
}

async function unfollowOasis(): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    const response = await oasisApi.unfollowOasis(props.oasis_id);
    if (response.data.code === 200) {
      emit('unfollow-success');
    }
  } finally {
    submitting.value = false;
  }
}

onMounted(() => {
  if (modalElement.value) modalInstance = new Modal(modalElement.value);
});

onBeforeUnmount(() => {
  modalInstance?.dispose();
});

defineExpose({ followOasis, unfollowOasis });
</script>
<template>
  <div class="modal-container">
    <div ref="modalElement" class="modal fade"  data-bs-backdrop="static" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-sm-custom">
        <div class="modal-content">
          <div class="modal-header">
            <div class="header-text">
              <h1 class="modal-title">加入私密空间</h1>
              <p class="modal-subtitle">请输入本部落管理员分享的邀请码</p>
            </div>
            <button type="button" class="btn-close-custom" data-bs-dismiss="modal" aria-label="关闭">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M12 4L4 12M4 4L12 12"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <form @submit.prevent="followPrivateOasis">
              <div class="input-wrapper">
                <input v-model.trim="inputPrivateCode" type="text" maxlength="10" class="form-control inputTextUi" placeholder="例如：OA-888" autocomplete="off" spellcheck="false"/>
              </div>
            </form>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-action-cancel" data-bs-dismiss="modal">
              取消
            </button>
            <button type="button" class="btn btn-action-submit"
              :disabled="!inputPrivateCode?.trim() || submitting"
              @click="followPrivateOasis">
              <span v-if="submitting" class="spinner-border spinner-border-sm me-1" role="status"></span>
              {{ submitting ? '验证中...' : '确认加入' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.modal-sm-custom {
  max-width: 400px;
}

.modal-content {
  background-color: #18181b;
  color: #f4f4f5;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  box-shadow:
    0 20px 40px -12px rgba(0, 0, 0, 0.75),
    0 0 0 1px rgba(255, 255, 255, 0.03);
  overflow: hidden;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 22px 24px 12px;
  border-bottom: none;
}

.modal-title {
  font-size: 17px;
  line-height: 24px;
  font-weight: 600;
  color: #fafafa;
  margin: 0;
  letter-spacing: 0.2px;
}

.modal-subtitle {
  font-size: 13px;
  line-height: 18px;
  color: #a1a1aa;
  margin: 4px 0 0;
}

.btn-close-custom {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin-top: -2px;
  margin-right: -4px;
  border: none;
  border-radius: 8px;
  background-color: transparent;
  color: #71717a;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease;

  &:hover {
    background-color: rgba(255, 255, 255, 0.08);
    color: #f4f4f5;
  }

  &:active {
    transform: scale(0.95);
  }
}

.modal-body {
  padding: 8px 24px 20px;

  form {
    width: 100%;
  }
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
.modal-footer {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 24px;
  background-color: rgba(255, 255, 255, 0.02);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}


</style>
