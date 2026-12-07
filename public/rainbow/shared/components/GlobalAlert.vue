<script setup lang="ts">
import { useAlert } from '../composables/useAlert';

const { alertVisible, alertMessage, alertKey, closeAlert } = useAlert();
</script>

<template>
  <div :key="alertKey" class="alertModal" :class="{ 'is-show': alertVisible }">
    <div class="custom-notify-body">
      <span class="custom-notify-close-btn" @click.stop="closeAlert">
        <svg xmlns="http://w3.org" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
          <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z"/>
        </svg>
      </span>
      <span class="custom-notify-text">{{ alertMessage }}</span>
    </div>
  </div>
</template>

<style lang="scss">
.alertModal {
  position: fixed;
  top: 24px;
  left: 50%;
  transform: translate(-50%, calc(-100% - 40px));
  opacity: 0;
  z-index: 2200;
  width: 100%;
  padding: 0 16px;
  transition:
    transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275),
    opacity 0.25s ease;
  pointer-events: none;

  &.is-show {
    transform: translate(-50%, 0);
    opacity: 1;
    pointer-events: auto;
  }

  @media (min-width: 481px) {
    max-width: 440px;
  }

  @media (max-width: 480px) {
    top: 12px;
    max-width: 100%;
    padding: 0 12px;
  }

  .custom-notify-body {
    background-color: #2b2d31 !important;
    border: 1px solid #3f4248 !important;
    border-radius: 6px;
    color: #f2f3f5;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 13.5px;
    line-height: 1.5;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45) !important;
    padding: 12px 36px 12px 16px;
    word-break: break-all;
    position: relative;

    @media (max-width: 480px) {
      font-size: 13px;
      padding: 10px 32px 10px 14px;
    }
  }

  .custom-notify-close-btn {
    position: absolute;
    top: 10px;
    right: 12px;
    color: #949ba4;
    cursor: pointer;
    transition: color 0.15s ease;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;

    &:hover {
      color: #ffffff;
    }

    @media (max-width: 480px) {
      top: 8px;
      right: 8px;
      padding: 6px;
    }
  }
}
</style>
