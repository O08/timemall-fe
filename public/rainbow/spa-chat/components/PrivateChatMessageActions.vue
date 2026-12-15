<script setup lang="ts">
import type { PrivateMessageRecord } from '../../shared/types/user.types';

const props = defineProps<{
  record: PrivateMessageRecord;
  currentUserId: string;
}>();

const emit = defineEmits<{
  (event: 'recall', messageId: string): void;
}>();

function canRecall(): boolean {
  if (!props.currentUserId || String(props.record.authorId) !== props.currentUserId) {
    return false;
  }
  const ageInSeconds = (Date.now() - new Date(props.record.createAt).getTime()) / 1000;
  return ageInSeconds >= 0 && ageInSeconds < 60;
}

function recallMessage(event: MouseEvent): void {
  const trigger = event.currentTarget;
  if (trigger instanceof HTMLButtonElement) {
    const menu = trigger.closest('details');
    if (menu) {
      menu.open = false;
    }
  }
  emit('recall', props.record.id);
}
</script>

<template>
  <div v-if="canRecall()" class="message-actions">
    <details class="message-actions-menu">
      <summary class="message-actions-trigger" aria-label="更多消息操作" title="更多消息操作">
        <i class="bi bi-three-dots" aria-hidden="true"></i>
      </summary>
      <div class="message-actions-options">
        <button type="button" class="message-action" @click="recallMessage">
          <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
          <span>撤回消息</span>
        </button>
      </div>
    </details>
  </div>
</template>

<style scoped lang="scss">
.message-actions {
  position: absolute;
  z-index: 2;
  top: 0;
  right: 12px;
  opacity: 0;
  transition: opacity 120ms ease;
}

.message-actions-menu {
  position: relative;
}

.message-actions-trigger {
  display: flex;
  width: 32px;
  height: 30px;
  align-items: center;
  justify-content: center;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 6px;
  background: #23252b;
  color: #c5c8d0;
  cursor: pointer;
  list-style: none;
}

.message-actions-trigger::-webkit-details-marker {
  display: none;
}

.message-actions-trigger:hover,
.message-actions-trigger:focus-visible,
.message-actions-menu[open] .message-actions-trigger {
  background: #34373e;
  color: #fff;
}

.message-actions-trigger:focus-visible,
.message-action:focus-visible {
  outline: 2px solid #5865f2;
  outline-offset: 2px;
}

.message-actions-options {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  min-width: 150px;
  padding: 5px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 8px;
  background: #23252b;
  box-shadow: 0 8px 24px rgb(0 0 0 / 35%);
}

.message-action {
  display: flex;
  width: 100%;
  min-height: 34px;
  align-items: center;
  gap: 9px;
  padding: 0 9px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #f38b8b;
  font-size: 13px;
  text-align: left;
}

.message-action:hover,
.message-action:focus-visible {
  background: rgb(248 113 113 / 12%);
  color: #ff9a9a;
}

@media (hover: none) {
  .message-actions {
    opacity: 1;
  }
}
</style>
