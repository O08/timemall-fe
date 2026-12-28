<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { Modal } from 'bootstrap';
import { CommissionTag } from '../../shared/constants/tm.constant';
import { useCommissionStore } from '../stores/commission.store';
import { transformInputNumberAsPositive, formatAmount } from '../../shared/utils/common.util';
import { useAlert } from '../../shared/composables/useAlert';
import type { CommissionItem } from '../types/commission.types';
import { vThrottleClick } from '../../shared/directives/throttleClick';



interface CommissionModalItem {
  id: string;
  title: string;
  bonus: string | number;
  sow: string;
  deliveryCycle: string | number;
}

const commissionStore = useCommissionStore();
const { showAlert } = useAlert();
const submitting = ref(false);

const addModalEl = ref<HTMLElement | null>(null);
const auditModalEl = ref<HTMLElement | null>(null);
const acceptModalEl = ref<HTMLElement | null>(null);
const editModalEl = ref<HTMLElement | null>(null);

let addModal: Modal | null = null;
let auditModal: Modal | null = null;
let acceptModal: Modal | null = null;
let editModal: Modal | null = null;

onMounted(() => {
  if (addModalEl.value) addModal = new Modal(addModalEl.value);
  if (auditModalEl.value) auditModal = new Modal(auditModalEl.value);
  if (acceptModalEl.value) acceptModal = new Modal(acceptModalEl.value);
  if (editModalEl.value) editModal = new Modal(editModalEl.value);
});

onBeforeUnmount(() => {
  addModal?.dispose();
  auditModal?.dispose();
  acceptModal?.dispose();
  editModal?.dispose();
});

// 统一封装异步操作、防连击锁与错误提示
async function runAction(
  action: () => Promise<{ code: number; message?: string }>,
  onSuccess: () => void
): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    const data = await action();
    if (data.code === 200) {
      onSuccess();
    } else {
      showAlert(
        `操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${data.message || '未知错误'}`
      );
    }
  } catch (err) {
    showAlert(
      `操作失败，请检查网络、查阅异常信息或联系技术支持。异常信息：${
        err instanceof Error ? err.message : String(err)
      }`
    );
  } finally {
    submitting.value = false;
  }
}


// ===== 发布新委托 =====
const addForm = reactive({
  title: '',
  bonus: '',
  sow: '',
  deliveryCycle: ''
});

const isAddFormValid = computed(() =>
  Boolean(addForm.title.trim() && addForm.bonus && addForm.sow.trim() && addForm.deliveryCycle)
);

function openAddModal(): void {
  Object.assign(addForm, { title: '', bonus: '', sow: '', deliveryCycle: '' });
  addModal?.show();
}

function submitAdd(): void {
  if (!isAddFormValid.value) return;
  runAction(
    () =>
      commissionStore.addCommission({
        title: addForm.title.trim(),
        bonus: addForm.bonus,
        sow: addForm.sow.trim(),
        deliveryCycle: addForm.deliveryCycle
      }),
    () => addModal?.hide()
  );
}

// ===== 审核委托 =====
const auditingItem = reactive<CommissionModalItem>({
  id: '',
  title: '',
  bonus: '',
  sow: '',
  deliveryCycle: ''
});

function openAuditModal(record: CommissionItem): void {
  Object.assign(auditingItem, {
    id: record.id,
    title: record.title,
    bonus: record.bonus,
    sow: record.sow,
    deliveryCycle: record.deliveryCycle ?? ''
  });
  auditModal?.show();
}

function submitAudit(tag: string): void {
  if (!auditingItem.id) return;
  runAction(
    () => commissionStore.examineCommission(auditingItem.id, tag),
    () => auditModal?.hide()
  );
}

// ===== 接取委托 =====
const viewingItem = reactive<CommissionModalItem>({
  id: '',
  title: '',
  bonus: '',
  sow: '',
  deliveryCycle: ''
});

function openAcceptModal(record: CommissionItem): void {
  Object.assign(viewingItem, {
    id: record.id,
    title: record.title,
    bonus: record.bonus,
    sow: record.sow,
    deliveryCycle: record.deliveryCycle ?? ''
  });
  acceptModal?.show();
}

function submitAccept(): void {
  if (!viewingItem.id) return;
  runAction(
    () => commissionStore.acceptCommission(viewingItem.id),
    () => acceptModal?.hide()
  );
}

// ===== 编辑与删除委托 =====
const editingItem = reactive({
  id: '',
  title: '',
  bonus: '',
  sow: ''
});
const initialEditSnapshot = reactive({
  title: '',
  bonus: '',
  sow: ''
});

// 自动比对当前输入是否有效且确实发生了实质修改
const isEditFormValid = computed(() => {
  const hasRequired = Boolean(editingItem.title.trim() && editingItem.bonus && editingItem.sow.trim());
  const isChanged =
    editingItem.title.trim() !== initialEditSnapshot.title.trim() ||
    String(editingItem.bonus) !== initialEditSnapshot.bonus ||
    editingItem.sow.trim() !== initialEditSnapshot.sow.trim();
  return hasRequired && isChanged;
});

function openEditModal(record: CommissionItem): void {
  const formattedBonus = Number(record.bonus).toFixed(0);
  Object.assign(editingItem, {
    id: record.id,
    title: record.title,
    bonus: formattedBonus,
    sow: record.sow
  });
  Object.assign(initialEditSnapshot, {
    title: record.title,
    bonus: formattedBonus,
    sow: record.sow
  });
  editModal?.show();
}

function submitEdit(): void {
  if (!isEditFormValid.value) return;
  runAction(
    () =>
      commissionStore.updateCommission({
        id: editingItem.id,
        title: editingItem.title.trim(),
        bonus: editingItem.bonus,
        sow: editingItem.sow.trim()
      }),
    () => editModal?.hide()
  );
}

function handleDelete(id: string): void {
  if (!id) return;
  runAction(
    () => commissionStore.deleteCommission(id),
    () => editModal?.hide()
  );
}

defineExpose({
  openAddModal,
  openAuditModal,
  openAcceptModal,
  openEditModal
});
</script>

<template>
  <!-- 新增任务模态框 -->
  <div ref="addModalEl" class="modal fade commission-modal" data-bs-backdrop="static" tabindex="-1">
    <div class="modal-dialog modal-fullscreen-lg-down modal-dialog-centered modal-lg">
      <div class="modal-content">
        <div class="modal-header">
          <div class="modal-header-content">
            <div class="modal-icon add"><i class="bi bi-plus-lg"></i></div>
            <div class="modal-header-text"><h5 class="modal-title">发布新委托</h5></div>
          </div>
          <button type="button" class="btn-modal-close" @click="addModal?.hide()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label"><span>任务</span></label>
            <textarea v-model="addForm.title" class="form-input" maxlength="80" rows="2" placeholder="请输入任务标题，最多80字符"></textarea>
            <div class="form-hint">简洁明了的标题可以让协作方快速理解任务内容</div>
          </div>
          <div class="form-group">
            <label class="form-label"><span>佣金（元）</span></label>
            <div class="bonus-input-wrapper">
              <span class="bonus-prefix">¥</span>
              <input @input="transformInputNumberAsPositive($event)" v-model="addForm.bonus" type="text" min="1" max="50000" class="form-input bonus-input" placeholder="1 - 50000" />
            </div>
            <div class="form-hint">设置合理的佣金可以吸引优质服务商</div>
          </div>
          <div class="form-group">
            <label class="form-label"><span>交付周期（天）</span></label>
            <div class="bonus-input-wrapper">
              <input @input="transformInputNumberAsPositive($event)" v-model="addForm.deliveryCycle" type="text" min="1" max="30" class="form-input bonus-input" placeholder="1 - 30" />
            </div>
            <div class="form-hint">服务商接取任务后需在指定的时间内完成交付</div>
          </div>
          <div class="form-group">
            <label class="form-label"><span>任务说明</span></label>
            <textarea v-model="addForm.sow" class="form-input" maxlength="4500" rows="10" placeholder="请详细描述任务要求、工作范围、交付标准等..."></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-modal-cancel" @click="addModal?.hide()">取消</button>
          <button type="button" class="btn-modal-primary" :disabled="!isAddFormValid || submitting" v-throttle-click="submitAdd">
            <i class="bi bi-send"></i> {{ submitting ? '发布中...' : '发布委托' }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 审核任务模态框 -->
  <div ref="auditModalEl" class="modal fade commission-modal" data-bs-backdrop="static" tabindex="-1">
    <div class="modal-dialog modal-fullscreen-lg-down modal-dialog-centered modal-lg">
      <div class="modal-content">
        <div class="modal-header">
          <div class="modal-header-content">
            <div class="modal-icon audit"><i class="bi bi-shield-check"></i></div>
            <div class="modal-header-text"><h5 class="modal-title">审核委托</h5></div>
          </div>
          <button type="button" class="btn-modal-close" @click="auditModal?.hide()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="info-card">
            <div class="info-row">
              <span class="info-label">任务</span>
              <span class="info-value title">{{ auditingItem.title }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">佣金（元）</span>
              <span class="info-value bonus"><span class="currency-symbol">¥</span>{{ formatAmount(auditingItem.bonus) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">交付周期</span>
              <span class="info-value bonus">{{ auditingItem.deliveryCycle }} 天</span>
            </div>
            <div class="info-row vertical">
              <span class="info-label">任务说明</span>
              <div class="info-value sow">{{ auditingItem.sow }}</div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-modal-danger" :disabled="submitting" v-throttle-click="()=>submitAudit(CommissionTag.ABOLISH)">
            <i class="bi bi-x-circle"></i> 否决
          </button>
          <button type="button" class="btn-modal-success" :disabled="submitting" v-throttle-click="()=>submitAudit(CommissionTag.ADD_TO_NEED_POOL)">
            <i class="bi bi-check-circle"></i> 通过
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- 接受任务模态框 -->
  <div ref="acceptModalEl" class="modal fade commission-modal" data-bs-backdrop="static" tabindex="-1">
    <div class="modal-dialog modal-fullscreen-lg-down modal-dialog-centered modal-lg">
      <div class="modal-content">
        <div class="modal-header">
          <div class="modal-header-content">
            <div class="modal-icon accept"><i class="bi bi-file-earmark-richtext"></i></div>
            <div class="modal-header-text"><h5 class="modal-title">接取委托</h5></div>
          </div>
          <button type="button" class="btn-modal-close" @click="acceptModal?.hide()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="info-card">
            <div class="info-row">
              <span class="info-label">任务</span>
              <span class="info-value title">{{ viewingItem.title }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">佣金（元）</span>
              <span class="info-value bonus"><span class="currency-symbol">¥</span>{{ formatAmount(viewingItem.bonus) }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">交付周期</span>
              <span class="info-value bonus">{{ viewingItem.deliveryCycle }} 天</span>
            </div>
            <div class="info-row vertical">
              <span class="info-label">任务说明</span>
              <div class="info-value sow">{{ viewingItem.sow }}</div>
            </div>
          </div>
          <div class="accept-rules">
            <div class="rules-header">
              <i class="bi bi-exclamation-triangle-fill"></i>
              <span>接取规则说明</span>
            </div>
            <ul class="rules-list">
              <li><strong>注意，委托任务功能主要用于鼓励参与共创活动的成员一起打造、运营与奉献社区，共同分享运营成果，如果部落商业化失败，可能会导致您无法兑现在相应部落的佣金。委托任务受共创协议保护，社群运营方在存续期间，在班蔚平台或外部取得的任何形式的收益均优先偿还共创者的奉献。</strong></li>
              <li>
              接取后委托将立即进入<strong>履约中</strong>状态，请在约定周期内（<strong>{{ viewingItem.deliveryCycle }} 天</strong>）按要求完成交付。
              </li>
              <li>交付成果经本部落管理员验收通过后，佣金将自动结算至您的账户。</li>
              <li>若无故逾期未交付或单方面违约，委托可能被退回重新派发并影响您的信誉记录。</li>
              <li>获取的佣金可通过【每日收账】兑现。</li>
            </ul>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-modal-cancel" @click="acceptModal?.hide()">再考虑</button>
          <button type="button" class="btn-modal-success" :disabled="submitting" v-throttle-click="submitAccept">
            <i class="bi bi-check-lg"></i> {{ submitting ? '接取中...' : '接取' }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <!--  编辑任务模态框 -->
  <div ref="editModalEl" class="modal fade commission-modal" data-bs-backdrop="static" tabindex="-1">
    <div class="modal-dialog modal-fullscreen-lg-down modal-dialog-centered modal-lg">
      <div class="modal-content">
        <div class="modal-header">
          <div class="modal-header-content">
            <div class="modal-icon edit"><i class="bi bi-pencil"></i></div>
            <div class="modal-header-text"><h5 class="modal-title">编辑委托</h5></div>
          </div>
          <button type="button" class="btn-modal-close" @click="editModal?.hide()">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label"><span>任务</span></label>
            <textarea v-model="editingItem.title" class="form-input" maxlength="80" rows="2" placeholder="请输入任务标题，最多80字符">
            </textarea>
          </div>
          <div class="form-group">
            <label class="form-label"><span>佣金</span></label>
            <div class="bonus-input-wrapper">
              <span class="bonus-prefix">¥</span>
              <input @input="transformInputNumberAsPositive($event)" v-model="editingItem.bonus" type="text" min="1" max="50000" class="form-input bonus-input"/>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label"><span>任务说明</span></label>
            <textarea v-model="editingItem.sow" class="form-input" maxlength="4500" rows="10" placeholder="请详细描述任务要求、工作范围、交付标准等..."></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-modal-danger" :disabled="submitting" v-throttle-click="()=>handleDelete(editingItem.id)">
            <i class="bi bi-trash3"></i> 删除
          </button>
          <button type="button" class="btn-modal-primary" :disabled="!isEditFormValid || submitting" v-throttle-click="submitEdit">
            <i class="bi bi-check-lg"></i> {{ submitting ? '保存中...' : '保存修改' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(-10px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes iconPop {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.15);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes btnShine {
  0% {
    left: -100%;
  }
  100% {
    left: 100%;
  }
}

.commission-modal {
  &.show .modal-dialog {
    animation: modalSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .modal-content {
    background: linear-gradient(180deg, #1e1e1e 0%, #171717 100%);
    border: 1px solid #2a2a2a;
    border-radius: 24px;
    box-shadow:
      0 25px 80px rgba(0, 0, 0, 0.5),
      0 0 0 1px rgba(255, 255, 255, 0.03) inset;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 28px 32px 24px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    background: linear-gradient(180deg, #222 0%, transparent 100%);
  }

  .modal-header-content {
    display: flex;
    align-items: center;
    gap: 18px;
  }

  .currency-symbol {
    font-size: 16px;
    font-weight: 600;
    margin-right: 2px;
    opacity: 0.9;
  }

  .modal-icon {
    width: 52px;
    height: 52px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 16px;
    animation: iconPop 0.4s ease 0.1s backwards;
    position: relative;

    &::before {
      content: '';
      position: absolute;
      inset: -3px;
      border-radius: 19px;
      opacity: 0.3;
      filter: blur(8px);
      z-index: -1;
    }

    i {
      font-size: 24px;
      color: #fff;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
    }

    &.add {
      background: linear-gradient(135deg, #3b82f6, #1d4ed8);
      &::before {
        background: #3b82f6;
      }
    }

    &.audit {
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      &::before {
        background: #8b5cf6;
      }
    }

    &.accept {
      background: linear-gradient(135deg, #22c55e, #16a34a);
      &::before {
        background: #22c55e;
      }
    }

    &.edit {
      background: linear-gradient(135deg, #3b82f6, #2563eb);
      &::before {
        background: #3b82f6;
      }
    }
  }

  .modal-header-text {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .modal-title {
    font-size: 20px;
    font-weight: 600;
    color: #fff;
    margin: 0;
    letter-spacing: -0.01em;
  }

  .btn-modal-close {
    width: 38px;
    height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    color: #71717a;
    cursor: pointer;
    transition: all 0.2s;

    i {
      font-size: 16px;
    }

    &:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 255, 255, 0.15);
      color: #fff;
      transform: rotate(90deg);
    }
  }

  .modal-body {
    padding: 32px;
    max-height: 60vh;
    overflow-y: auto;

    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-track {
      background: transparent;
    }

    &::-webkit-scrollbar-thumb {
      background: #333;
      border-radius: 3px;

      &:hover {
        background: #444;
      }
    }
  }

  .modal-footer {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 24px 32px;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    background: rgba(0, 0, 0, 0.2);
  }
}

.form-group {
  margin-bottom: 28px;

  &:last-child {
    margin-bottom: 0;
  }
}

.form-label {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 500;
  color: #e4e4e7;
}

.form-input {
  width: 100%;
  padding: 16px 18px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  color: #fff;
  font-size: 15px;
  line-height: 1.6;
  resize: vertical;
  transition: all 0.25s ease;

  &::placeholder {
    color: #52525b;
  }

  &:hover:not(:focus) {
    border-color: rgba(255, 255, 255, 0.18);
    background: rgba(0, 0, 0, 0.35);
  }

  &:focus {
    outline: none;
    border-color: #3b82f6;
    background: rgba(59, 130, 246, 0.08);
    box-shadow:
      0 0 0 4px rgba(59, 130, 246, 0.12),
      0 4px 12px rgba(0, 0, 0, 0.15);
  }
}

.form-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 12px;
  color: #71717a;
}

.bonus-input-wrapper {
  display: flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  overflow: hidden;
  transition: all 0.25s ease;

  &:hover:not(:focus-within) {
    border-color: rgba(255, 255, 255, 0.18);
  }

  &:focus-within {
    outline: none;
    border-color: #3b82f6;
    background: rgba(59, 130, 246, 0.08);
    box-shadow:
      0 0 0 4px rgba(59, 130, 246, 0.12),
      0 4px 12px rgba(0, 0, 0, 0.15);
  }

  .bonus-prefix {
    padding: 16px 0 16px 18px;
    font-size: 22px;
    font-weight: 700;
    color: #eab308;
    transition: transform 0.2s;
  }

  &:focus-within .bonus-prefix {
    transform: scale(1.1);
  }

  .bonus-input {
    border: none;
    border-radius: 0;
    background: transparent;
    padding-left: 12px;
    font-size: 22px;
    font-weight: 700;
    font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
    letter-spacing: 0.02em;

    &:focus {
      box-shadow: none;
      background: transparent;
    }

    &::placeholder {
      color: #404040;
    }
  }
}

.info-card {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, transparent 100%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  overflow: hidden;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  transition: background 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.02);
  }

  &:last-child {
    border-bottom: none;
  }

  &.vertical {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;

    &:hover {
      background: transparent;
    }
  }
}

.info-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #71717a;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.05em;

  &::before {
    content: '';
    width: 3px;
    height: 14px;
    background: #3b82f6;
    border-radius: 2px;
  }
}

.info-value {
  font-size: 15px;
  color: #e4e4e7;

  &.title {
    font-weight: 600;
    font-size: 16px;
    color: #fff;
    text-align: left;
    flex: 1;
    margin-left: 24px;
    line-height: 1.5;
    word-break: break-all;
  }

  &.bonus {
    font-size: 28px;
    font-weight: 800;
    color: #eab308;
    font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
    letter-spacing: -0.02em;
    text-shadow: 0 0 20px rgba(234, 179, 8, 0.3);
  }

  &.sow {
    width: 100%;
    max-height: 220px;
    overflow-y: auto;
    font-size: 14px;
    line-height: 1.8;
    color: #a1a1aa;
    white-space: pre-wrap;
    word-break: break-word;
    padding: 16px;
    background: rgba(0, 0, 0, 0.25);
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.04);

    &::-webkit-scrollbar {
      width: 5px;
    }

    &::-webkit-scrollbar-thumb {
      background: #333;
      border-radius: 3px;
    }
  }
}

.btn-modal-primary {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 28px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border: 1px solid transparent;
  border-radius: 12px;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  overflow: hidden;
  margin: 0;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  }

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(59, 130, 246, 0.4);

    &::before {
      animation: btnShine 0.5s ease;
    }
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    background: #3f3f46;
    pointer-events: none;
  }
}


.btn-modal-success {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 28px;
  background: linear-gradient(135deg, #22c55e, #16a34a);
  border: 1px solid transparent;
  border-radius: 12px;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  overflow: hidden;
  margin: 0;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  }

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(34, 197, 94, 0.4);

    &::before {
      animation: btnShine 0.5s ease;
    }
  }
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(34, 197, 94, 0.4);

    &::before {
      animation: btnShine 0.5s ease;
    }
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    pointer-events: none;
  }
}

.btn-modal-danger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 28px;
  background: transparent;
  border: 1px solid rgba(239, 68, 68, 0.5);
  border-radius: 12px;
  color: #ef4444;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  margin: 0;

  &:hover {
    background: rgba(239, 68, 68, 0.12);
    border-color: #ef4444;
    box-shadow: 0 4px 16px rgba(239, 68, 68, 0.15);
  }
  &:hover:not(:disabled) {
    background: rgba(239, 68, 68, 0.12);
    border-color: #ef4444;
    box-shadow: 0 4px 16px rgba(239, 68, 68, 0.15);
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    pointer-events: none;
  }
}

.btn-modal-cancel {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 28px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  color: #a1a1aa;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s ease;
  margin: 0;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.18);
    color: #fff;
  }
}

.accept-rules {
  margin-top: 16px;
  padding: 14px 16px;
  background: rgba(245, 158, 11, 0.06);
  border: 1px solid rgba(245, 158, 11, 0.2);
  border-radius: 12px;

  .rules-header {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #fbbf24;
    margin-bottom: 8px;
  }

  .rules-list {
    margin: 0;
    padding-left: 18px;
    font-size: 12.5px;
    line-height: 1.65;
    color: #a1a1aa;

    li + li {
      margin-top: 4px;
    }

    strong {
      color: #e4e4e7;
      font-weight: 500;
    }
  }
}
// screen lg ui
@media (max-width: 991.98px) {
  .commission-modal {
    .modal-content {
      border-radius: 0;
    }

    .modal-header,  .modal-footer ,.modal-body {
      padding: 16px;
    }

    .modal-icon {
      width: 40px;
      height: 40px;
      border-radius: 12px;

      i {
        font-size: 18px;
      }
    }

    .modal-title {
      font-size: 16px;
    }

    .modal-body {
      max-height: unset;
    }
  }

  .info-row {
    &:not(.vertical) {
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
    }

    .info-value.title {
      text-align: left;
      margin-left: 0;
    }
  }
}

@media (max-width: 767.98px) {
    .modal-footer {
      flex-direction: column-reverse;
      button {
        width: 100%;
        justify-content: center;
      }
    }
}
</style>
