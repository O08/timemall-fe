<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { oasisApi } from '../../shared/api/oasis.api';
import { transformInputNumberAsPositive } from '../../shared/utils/common.util';
import { useAlert } from '../../shared/composables/useAlert';
import { vThrottleClick } from '../../shared/directives/throttleClick';


interface AlipayRecord {
  id: string;
  payeeAccount: string;
  payeeRealName: string;
  [key: string]: unknown;
}

const { showAlert } = useAlert();

const isProcessingTrans = ref(false);
const alipayList = ref<AlipayRecord[]>([]);

const trans = ref({
  drawable: 0.00 as number,
  amount: '',
  id: '' as string
});

const alipayAccount = ref({
  payeeAccount: '',
  payeeRealName: ''
});

const alipayDelId = ref<string>('');
const showAddModal = ref(false);
const showManageModal = ref(false);
const submitting = ref(false);

const isWithdrawDisabled = computed(() => {
  return (
    !trans.value.id || !trans.value.amount ||  Number(trans.value.drawable) < Number(trans.value.amount) || isProcessingTrans.value
  );
});
const isAddDisabled = computed(() => {
  return (
    !alipayAccount.value.payeeAccount.trim() ||
    !alipayAccount.value.payeeRealName.trim() ||
    submitting.value
  );
});
const isDelDisabled = computed(() => {
  return !alipayDelId.value || submitting.value;
});

async function retrieveAlipayAccounts(): Promise<void> {
  return oasisApi
    .getAlipayAccounts()
    .then(({ data }) => {
      if (data.code === 200) {
        alipayList.value = data.alipay?.records || [];
      }
    })
    .catch((error) => {
      console.error('获取支付宝账号列表失败:', error);
    });
}


async function retrieveFinInfo(): Promise<void> {
  return oasisApi
    .retrieveBrandFinInfo()
    .then(({ data }) => {
      if (data.code === 200 && data.billboard) {
        trans.value.drawable = Number(data.billboard.drawable ?? 0);
      }
    })
    .catch((error) => {
      console.error('获取可取余额失败:', error);
    });
}

async function handleWithdraw(): Promise<void> {
  if (isProcessingTrans.value || isWithdrawDisabled.value) return;

  isProcessingTrans.value = true;
  return oasisApi
    .withdrawToAlipayAccount(trans.value.amount, trans.value.id)
    .then(async ({ data }) => {
      if (data.code == 200) {
        await retrieveFinInfo();
        trans.value.amount = '';
        showAlert('处理成功！');
        return;
      }
      if (data.code == 503) {
        showAlert('处理失败，请检查账号信息或到联系我们页面寻求支持！');
        return;
      }
      if (data.code === 40034) {
        showAlert('您已被限额，当日累积转出金额限制为500元！');
        return;
      }
      showAlert(`操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${data.message || '未知错误'}`);
    })
    .catch(() => {
      showAlert('网络异常或系统繁忙，请稍后再试。');
    })
    .finally(() => {
      isProcessingTrans.value = false;
    });
}


function closeAddModal(): void {
  showAddModal.value = false;
  alipayAccount.value = { payeeAccount: '', payeeRealName: '' };
}

async function handleAddAlipayAccount(): Promise<void> {
  if (isAddDisabled.value) return;
  submitting.value = true;
  const { payeeAccount, payeeRealName } = alipayAccount.value;

  return oasisApi
    .addNewAlipayAccount(payeeAccount.trim(), payeeRealName.trim())
    .then(async ({ data }) => {
      if (data.code == 200) {
        await retrieveAlipayAccounts();
        closeAddModal();
        showAlert('添加成功！');
      }
      if (data.code != 200) {
        showAlert(data.message || '添加失败，请检查账号信息');
      }
    })
    .catch(() => {
      showAlert('网络异常，添加失败');
    }).finally(() => {
      submitting.value = false;
    });
}


function closeManageModal(): void {
  showManageModal.value = false;
  alipayDelId.value = '';
}

async function handleDelAlipayAccount(): Promise<void> {
  if (isDelDisabled.value) return;
  submitting.value = true;
  return oasisApi
    .deleteAlipayAccount(alipayDelId.value)
    .then(async ({ data }) => {
      if (data.code === 200) {
        if (trans.value.id === alipayDelId.value) {
          trans.value.id = '';
        }
        await retrieveAlipayAccounts();
        alipayDelId.value = '';
      }
      if (data.code != 200) {
        showAlert(data.message || '删除失败，请检查账号信息');
      }
    })
    .catch(() => {
      showAlert('删除失败，请稍后重试');
    }).finally(() => {
      submitting.value = false;
    });
}


onMounted(() => {
  retrieveAlipayAccounts();
  retrieveFinInfo();
});
</script>
<template>
  <div class="withdraw-container d-flex justify-content-center align-items-center flex-column mx-3">
    <div class="d-flex justify-content-center">
      <h4>资金转出</h4>
    </div>

    <div class="form-box pt-5">
      <form class="form-withdraw" @submit.prevent>
        <div class="mt-3">
          <label for="accountDrawable" class="form-label">可取余额（元）</label>
          <input id="accountDrawable" v-model="trans.drawable" type="text" class="form-control disable-input" style="color: rgb(96, 165, 250); font-weight: 600" disabled/>
        </div>

        <div class="mt-3">
          <label for="alipaySelect" class="form-label">
            支付宝账号
            <button  type="button"  class="btn btn-primary add-icon" @click="showAddModal = true">
              <i class="bi bi-plus-circle-fill ms-2"></i>
            </button>
          </label>
          <select id="alipaySelect" v-model="trans.id" class="form-select filter_btn" aria-label="Default select example">
            <option value="">请选择</option>
            <option v-for="record in alipayList" :key="record.id"  :value="record.id">
              {{ record.payeeAccount }}
            </option>
          </select>
        </div>

        <div class="mt-3">
          <label for="transferAmount" class="form-label">取出金额（元）</label>
          <input
            id="transferAmount"
            v-model="trans.amount"
            style="color: #d55f6f; font-weight: 600"
            min="1"
            max="50000"
            step="1"
            type="text"
            class="form-control"
            @input="transformInputNumberAsPositive" autocomplete="off"/>
        </div>

        <div class="mt-1 help-text">
          <div class="row">
            <div class="col-7 d-flex align-items-center">
              <i class="bi bi-question-circle"></i>
              <span class="ms-1">转出需收取3%服务费率</span>
            </div>
            <div class="col-5 d-flex justify-content-end">
              <button  type="button"  class="btn btn-primary add-icon"
                @click="showManageModal = true">
                <span style="font-size: 12px">支付账号管理</span>
              </button>
            </div>
          </div>
        </div>

        <div class="mt-5">
          <button  :disabled="isWithdrawDisabled" type="submit" class="btn btn-action-submit w-100" :class="{ disabled: isWithdrawDisabled }" v-throttle-click="handleWithdraw">
            <span class="btn-content-wrapper">
              <span v-if="isProcessingTrans" class="btn-spinner"></span>
              <span>{{ isProcessingTrans ? '处理中...' : '确认转出' }}</span>
            </span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- 弹窗：添加支付宝账号 -->
  <div v-if="showAddModal" class="modal-container">
    <div class="modal-backdrop fade show"></div>
    <div id="addAccountInfoModal"  class="modal fade show d-block dcModal" tabindex="-1" aria-labelledby="addAccountInfoModalLabel" aria-modal="true" role="dialog">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content text-color-dark">
          <div class="modal-header">
            <h1 id="addAccountInfoModalLabel" class="modal-title fs-6">添加支付宝账号</h1>
            <button @click="closeAddModal" id="closeAddAccountInfoModal"  type="button" class="btn-close btn-close-white" aria-label="Close">
            </button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="handleAddAlipayAccount">
              <div class="mb-3 mt-3">
                <label for="inputPayeeAccount" class="form-label">支付宝账号</label>
                <input id="inputPayeeAccount" v-model="alipayAccount.payeeAccount" type="text" maxlength="100"  class="form-control" placeholder="邮箱/手机号" autocomplete="off"/>
              </div>
              <div class="mb-3">
                <label for="inputPayeeRealName" class="form-label">真实名称</label>
                <input  id="inputPayeeRealName"  v-model="alipayAccount.payeeRealName" type="text" maxlength="100"  class="form-control" placeholder="姓名/主体名称" autocomplete="off"/>
              </div>
            </form>
          </div>
          <div class="modal-footer border-0">
            <button v-throttle-click="handleAddAlipayAccount" :disabled="isAddDisabled" :class="{ disabled: isAddDisabled }" type="button" class="btn btn-action-submit w-100">
              添加
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 弹窗：支付账号管理 -->
  <div v-if="showManageModal" class="modal-container">
    <div class="modal-backdrop fade show"></div>
    <div id="alipayAccountMangementModal"  class="modal fade show d-block fullscreen-mb-modal dcModal" tabindex="-1" aria-labelledby="alipayAccountMangementModalLabel" aria-modal="true" role="dialog">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" style="max-width: 440px">
        <div class="modal-content border-0">
          <div class="modal-header border-0">
            <h1 id="alipayAccountMangementModalLabel" class="modal-title">支付账号管理</h1>
          </div>

          <div class="modal-body">
            <div v-show="alipayList.length === 0" class="financial-empty-well">
              未找到相关数据，请先绑定您的结算账户。
            </div>

            <ul v-show="alipayList.length > 0" class="list-group list-group-flush">
              <li v-for="record in alipayList"  :key="record.id"  class="account-item-row">
                <label class="account-check-capture" :for="'radio-' + record.id">
                  <input  :id="'radio-' + record.id" :value="record.id"  v-model="alipayDelId" class="form-check-input"  type="radio"  name="alipayAccounts"/>
                  <div class="account-meta-deck">
                    <span class="meta-line ellipsis-1">
                      姓名: <span class="field-value-highlight">{{ record.payeeRealName }}</span>
                    </span>
                    <span class="meta-line ellipsis-1">
                      登录号: <span class="field-value-highlight">{{ record.payeeAccount }}</span>
                    </span>
                  </div>
                </label>
              </li>
            </ul>
          </div>

          <div class="modal-footer modal-footer-minimal">
            <button type="button" class="btn btn-action-cancel"  @click="closeManageModal">
              取消
            </button>

            <button :disabled="isDelDisabled" type="button" class="btn btn-action-remove"
              :class="{ disabled: isDelDisabled }"
              @click="handleDelAlipayAccount">
              确认删除
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style lang="scss">
.withdraw-container {
  padding-top: 96px;
  .form-withdraw {
    width: 400px;

    .form-label {
      color: #b5bac1;
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .form-control,
    .form-select {
      background-color: #1e1f22;
      border: 1px solid transparent;
      border-radius: 4px;
      color: #dbdee1;
      font-size: 14px;
      padding: 10px 14px;
      transition: border-color 0.2s ease;

      &:focus {
        border-color: #5865f2;
        box-shadow: none;
      }
    }

    .form-select {
      background-image: url("data:image/svg+xml,%3csvg xmlns='http://w3.org' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23b5bac1' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3e%3c/svg%3e") !important;
    }
  }

  .help-text {
    font-size: 12px;
    color: #949ba4;
  }

  .add-icon {
    background-color: inherit;
    border: none;
    color: #3483fa;
    opacity: 0.7;
    padding: 0;

    &:hover,
    &:focus,
    &:active {
      background-color: inherit !important;
      opacity: 1;
      color: #3483fa !important;
      box-shadow: none !important;
    }
  }
}

.dcModal {
  .modal-content {
    background-color: #313338 !important;
    color: #f2f3f5;
    border-radius: 8px !important;
  }
  .modal-header {
    border-color: #3f4248;
  }
  .form-label {
    color: #b5bac1 !important;
    font-weight: 600;
    font-size: 12px;
  }
  .form-control {
    background-color: #1e1f22 !important;
    border: 1px solid transparent !important;
    border-radius: 4px !important;
    color: #dbdee1 !important;
    font-size: 14px;
    padding: 10px 14px !important;
    &:focus {
      border-color: #5865f2 !important;
      box-shadow: none !important;
    }
  }

  .form-control {
    &::placeholder {
      color: #72767d ;
      opacity: 1;  
      font-size: 13.5px;
    }

    &::-webkit-input-placeholder {
      color: #72767d ;
      font-size: 13.5px;
    }

    &::-moz-placeholder {
      color: #72767d ;
      opacity: 1;
    }

    &:-ms-input-placeholder {
      color: #72767d;
    }
  }
}

#alipayAccountMangementModal {
  .modal-content {
    background-color: #313338 !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #f2f3f5;
    border-radius: 8px !important;
    border: 1px solid #3f4248 !important;
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.6) !important;
  }

  .modal-header {
    border-bottom: 1px solid #3f4248 !important;
    padding: 8px 12px !important;

    .modal-title {
      font-size: 16px !important;
      font-weight: 700 !important;
      color: #ffffff !important;
      letter-spacing: 0.3px;
    }
  }

  .modal-body {
    padding: 8px 12px !important;
  }

  .financial-empty-well {
    background-color: #1e1f22 !important;
    border: 1px dashed #262626;
    border-radius: 6px;
    padding: 28px;
    text-align: center;
    color: #949ba4 !important;
    font-size: 13.5px;
    line-height: 1.6;
  }

  .list-group-flush {
    background: transparent !important;
    border: none !important;
    padding: 0 !important;
    margin: 0 !important;
  }

  .account-item-row {
    background-color: #2b2d31 !important;
    border: 1px solid transparent;
    border-radius: 6px !important;
    margin-bottom: 8px !important;
    padding: 0 !important;
    overflow: hidden;
    transition: background-color 0.12s ease, border-color 0.12s ease;

    &:hover {
      background-color: #35373c !important;
    }

    &:has(.form-check-input:checked) {
      border-color: #5865f2 !important;
      background-color: rgba(88, 101, 242, 0.05) !important;
    }
  }

  .account-check-capture {
    display: flex !important;
    align-items: center;
    width: 100%;
    padding: 14px 16px !important;
    margin: 0 !important;
    cursor: pointer;
    position: relative;

    .form-check-input {
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      opacity: 0 !important;
      cursor: pointer !important;
      z-index: 2;
    }

    .account-meta-deck {
      display: flex;
      flex-direction: column;
      gap: 4px;
      z-index: 1;
      max-width: calc(100% - 24px);

      .meta-line {
        font-size: 12px;
        color: #949ba4;
        font-weight: 600;

        .field-value-highlight {
          color: #dbdee1;
          font-weight: 500;
        }
      }
    }

    &::after {
      content: "";
      width: 6px;
      height: 6px;
      background-color: transparent;
      border-radius: 50%;
      position: absolute;
      right: 18px;
      top: 50%;
      transform: translateY(-50%);
      transition: background-color 0.15s ease;
      z-index: 1;
    }

    &:has(.form-check-input:checked)::after {
      background-color: #23a55a !important;
    }
  }

  .modal-footer-minimal {
    border: none !important;
    background-color: #2b2d31 !important;
    padding: 8px 12px !important;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom-left-radius: 8px !important;
    border-bottom-right-radius: 8px !important;
  }
}

.btn-action-cancel {
  background-color: #4e5058 !important;
  color: #ffffff !important;
  border: none !important;
  font-size: 14px;
  font-weight: 500;
  padding: 10px 12px !important;
  border-radius: 4px !important;
  &:hover {
    background-color: #6d6f78 !important;
  }
}

.btn-action-remove {
  background-color: #da373c !important;
  color: #ffffff !important;
  border: none !important;
  font-size: 14px;
  font-weight: 500;
  padding: 10px 12px !important;
  border-radius: 4px !important;
  &:hover:not(.disabled) {
    background-color: #a92b2f !important;
  }
  &.disabled {
    opacity: 0.4 !important;
    pointer-events: none;
  }
}

.btn-content-wrapper {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  margin-right: 8px;
  border: 2px solid rgba(255, 255, 255, 0.25);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: btn-spin 0.6s linear infinite;
  flex-shrink: 0;
}

@keyframes btn-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.ellipsis-1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 767.98px) {
  .withdraw-container {
    .form-box,
    .form-withdraw {
      width: 100%;
    }
    .add-icon {
      font-size: 12px;
    }
  }
}

@media (max-width: 575.98px) {
  .fullscreen-mb-modal .modal-dialog {
    max-width: 100% !important;
    width: 100%;
    height: 100%;
    margin: 0;

    .modal-content {
      height: 100%;
      border-radius: 0 !important;
    }
  }
}
</style>
