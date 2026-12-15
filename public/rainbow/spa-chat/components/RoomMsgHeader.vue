<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import BubbleInviteModal from '../../shared/components/BubbleInviteModal.vue';
import ClearConversationModal from './ClearConversationModal.vue';

const props = defineProps<{
  friendId: string;
  friendName: string;
  brandId: string;
  isLoadingProfile: boolean;
  showActions: boolean;
  isClearingConversation: boolean;
}>();

const emit = defineEmits<{
  (event: 'open-mobile-nav'): void;
  (event: 'clear-conversation'): void;
}>();

const actionsMenuOpen = ref(false);
const clearConfirmationVisible = ref(false);
const inviteVisible = ref(false);
const headerActionsElement = ref<HTMLElement | null>(null);
const actionsMenuTrigger = ref<HTMLButtonElement | null>(null);
const actionsMenuElement = ref<HTMLElement | null>(null);

function closeActionsMenu(): void {
  actionsMenuOpen.value = false;
}

function toggleActionsMenu(): void {
  actionsMenuOpen.value = !actionsMenuOpen.value;
  if (actionsMenuOpen.value) {
    void nextTick(() => {
      actionsMenuElement.value?.querySelector<HTMLButtonElement>('button')?.focus();
    });
  }
}

function openInviteModal(): void {
  if (!props.brandId) {
    return;
  }
  closeActionsMenu();
  inviteVisible.value = true;
}

function openClearConfirmation(): void {
  closeActionsMenu();
  clearConfirmationVisible.value = true;
}

function focusActionTrigger(): void {
  actionsMenuTrigger.value?.focus();
}

function closeClearConfirmation(): void {
  clearConfirmationVisible.value = false;
}

function handlePointerDown(event: PointerEvent): void {
  if (event.target instanceof Node && !headerActionsElement.value?.contains(event.target)) {
    closeActionsMenu();
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && actionsMenuOpen.value) {
    closeActionsMenu();
    focusActionTrigger();
  }
}

watch(() => [props.friendId, props.brandId], () => {
  closeActionsMenu();
  clearConfirmationVisible.value = false;
  inviteVisible.value = false;
});

watch(
  () => props.showActions,
  (showActions) => {
    if (!showActions) {
      closeActionsMenu();
    }
  }
);

onMounted(() => {
  document.addEventListener('pointerdown', handlePointerDown);
  document.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handlePointerDown);
  document.removeEventListener('keydown', handleKeydown);
});

defineExpose({ closeClearConfirmation });
</script>

<template>
  <header class="room-msg-header page-header">
    <button
      type="button"
      class="page-header-menu"
      aria-label="打开导航"
      @click="emit('open-mobile-nav')">
      <i class="bi bi-list" aria-hidden="true"></i>
    </button>
    <div class="room-header-contact">
      <div class="room-header-copy">
        <span class="page-header-title">
          {{ friendName || (isLoadingProfile ? '正在加载联系人...' : '私信') }}
        </span>
      </div>
    </div>
    <div v-if="showActions" ref="headerActionsElement" class="room-header-tools">
      <div class="room-header-overflow">
        <button
          ref="actionsMenuTrigger"
          type="button"
          class="room-header-action room-header-more-trigger"
          aria-label="更多会话操作"
          aria-controls="room-header-actions-menu"
          :aria-expanded="actionsMenuOpen"
          @click="toggleActionsMenu">
          <i class="bi bi-three-dots-vertical" aria-hidden="true"></i>
        </button>
        <div
          v-show="actionsMenuOpen"
          id="room-header-actions-menu"
          ref="actionsMenuElement"
          class="room-header-actions-menu"
          role="group"
          aria-label="会话操作">
          <button
            v-if="brandId"
            type="button"
            class="room-header-menu-item"
            @click="openInviteModal">
            <i class="bi bi-building-add" aria-hidden="true"></i>
            <span>邀请加入部落</span>
          </button>
          <button
            type="button"
            class="room-header-menu-item room-header-menu-item--danger"
            @click="openClearConfirmation">
            <i class="bi bi-trash3" aria-hidden="true"></i>
            <span>清空聊天记录</span>
          </button>
        </div>
      </div>
    </div>
  </header>
  <ClearConversationModal
    v-model="clearConfirmationVisible"
    :friend-name="friendName"
    :is-clearing="isClearingConversation"
    @confirm="emit('clear-conversation')"
    @hidden="focusActionTrigger"/>
  <BubbleInviteModal
    v-if="brandId"
    v-model="inviteVisible"
    :brand-id="brandId"/>
</template>
