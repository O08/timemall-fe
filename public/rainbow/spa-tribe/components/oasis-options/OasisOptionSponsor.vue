<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import { Modal } from 'bootstrap';
import type { OasisAnnounce } from '../../../shared/types/oasis.types';
import { oasisApi } from '../../../shared/api/oasis.api';
import { EnvWebsite } from  '../../../shared/constants/tm.constant';
import { copyToClipboard } from '../../../shared/utils/clipboard.util';
import { useAlert } from '../../../shared/composables/useAlert';
import { transformInputNumberAsPositive } from '../../../shared/utils/common.util';

const modalInsId = useId();

const props = defineProps<{
  oasis_id: string;
  oasis_announce: Partial<OasisAnnounce>;
}>();

const { showAlert } = useAlert();

const currentDomain = window.location.hostname === 'localhost' ? EnvWebsite.LOCAL : EnvWebsite.PROD;

const modalElement = ref<HTMLElement | null>(null);
let modalInstance: Modal | null = null;

const amount = ref<string | number>('');
const brandDrawable = ref<number>(0);
const oasisDrawable = ref<number>(0);
const submitting = ref(false);

const kindnessShareUrl = computed(() => {
  return `${currentDomain}/${props.oasis_announce?.handle || ''}/kindness`;
});

const canSubmit = computed(() => {
  const val = Number(amount.value);
  return val > 0 && brandDrawable.value >= val && !submitting.value;
});

async function retrieveBalances(): Promise<void> {
  const [oasisRes, brandRes] = await Promise.all([
    oasisApi.retrieveOasisFinInfo(props.oasis_id),
    oasisApi.retrieveBrandFinInfo()
  ]);
  if (oasisRes.data.code === 200) oasisDrawable.value = oasisRes.data.billboard.drawable;
  if (brandRes.data.code === 200) brandDrawable.value = brandRes.data.billboard.drawable;
}

async function copyKindnessShareUrl(url: string): Promise<void> {
  if (!url) return;
  const ok = await copyToClipboard(url);
  if (ok) {
    showAlert('已成功复制链接到剪贴板');
  } else {
    showAlert('有黑魔法，复制失败，尝试再次复制或者其他方式~');
  }
}

async function submitSponsor(): Promise<void> {
  if (!canSubmit.value) return;
  submitting.value = true;
  try {
    const response = await oasisApi.topUptoOasis(amount.value, props.oasis_id);
    if (response.data.code === 200) {
      modalInstance?.hide();
      amount.value = '';
      showAlert('打款成功，感谢您对部落的助力，祝您生活愉快');
    } else {
      showAlert(response.data.message);
    }
  } finally {
    submitting.value = false;
  }
}

async function openModal(): Promise<void> {
  amount.value = '';
  await retrieveBalances();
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
            <h1 class="modal-title">助力部落</h1>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body d-flex justify-content-center">
            <form>
              <div class="mt-3">
                <label :for="`${modalInsId}-sponsorBrandBalance`" class="form-label">
                  您的账户余额<a class="url-link-sm-1 ms-1 go-topup" href="/estudio/studio-shop">充值</a>
                </label>
                <input :id="`${modalInsId}-sponsorBrandBalance`" :value="brandDrawable" type="text" class="form-control" disabled />
              </div>
              <div class="mt-3">
                <label :for="`${modalInsId}-sponsorOasisBalance`" class="form-label">部落余额</label>
                <input :id="`${modalInsId}-sponsorOasisBalance`" :value="oasisDrawable" type="text" class="form-control" disabled />
              </div>
              <div class="mt-3">
                <label :for="`${modalInsId}-sponsorAmount`" class="form-label">助力金额</label>
                <input :id="`${modalInsId}-sponsorAmount`"  v-model="amount"
                  placeholder="请输入助力金额"
                  min="1"
                  max="50000"
                  type="text"
                  class="form-control inputTextUi"
                  @input="transformInputNumberAsPositive($event)"/>
              </div>
              <div class="help-text ms-1 mt-1" style="font-size: 12px">
                <i class="bi bi-question-circle"></i>
                <span class="ms-1">特别提示：助力金额将转化为同等数额的贡献值</span>
              </div>
              <div class="link-invite-section mt-3" style="border-radius: 6px; background: rgb(30, 31, 34)">
                <div class="other-invite">分享链接贴给朋友粉丝</div>
                <div class="invite-link-container">
                  <div class="invite-link-wrp">
                    <div class="link-content-block">
                      <input type="text" class="input-link" :value="kindnessShareUrl" disabled />
                    </div>
                    <div>
                      <button type="button" class="btn btn-primary link-btn" @click="copyKindnessShareUrl(kindnessShareUrl)">
                        复制
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="w-100" style="height: 16px"></div>
            </form>
          </div>
          <div class="modal-footer btn-light">
            <button type="button" class="btn btn-action-cancel" data-bs-dismiss="modal">
              取消
            </button>
            <button type="button"  class="btn btn-action-submit" :disabled="!canSubmit"
              @click="submitSponsor">
              赞助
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
.go-topup {
  color: #5865f2;
  font-size: 10px;
  text-decoration: none;
}
.go-topup:hover{
  text-underline-offset: .25em;
  text-decoration-line: underline;
  text-decoration-style: dashed;
  text-decoration-color: #5865f2;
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

.invite-link-container {
  box-sizing: border-box;
  position: relative;
  border: none;
  cursor: pointer;
  border-radius: 3px;
  height: 40px;
  margin-top: 10px;
  background-color: #fff;
}
.invite-link-wrp{
  display: flex;
  justify-content: start;
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  flex-wrap: nowrap;
  flex: 1 1 auto;
  padding: 8px;

}
.link-content-block{
  display: flex;
  position: relative;
  flex: 1 1 auto;
  margin-right: 10px;
  justify-content: start;
}
.invite-link-container,.other-invite{
  margin-left: 1rem;
  margin-right: 1rem;
}
.link-invite-section{
  background-color: #4e50584d;
  padding-top: 20px;
  padding-bottom: 20px;
}
.input-link{
  width: 100%;
  border: none;
  background-color: unset;
  color: #6d757a;
}
.invite-link-wrp{
  background-color: #343434;
}

.link-btn{
  padding: 2px 10px !important;
  border-radius: 2px;
  font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    height: 28px;
    width: 70px;
}
.other-invite{
  font-size: 12px;
    line-height: 1.3333333333333333;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .02em;
    color: #6d757a;
}
</style>
