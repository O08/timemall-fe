import { ref, nextTick } from 'vue';

const alertVisible = ref(false);
const alertMessage = ref('');
const alertKey = ref(0);

let rafId: number | undefined;
let autoCloseTimer: number | undefined;

function clearTimers(): void {
  if (rafId !== undefined) {
    window.cancelAnimationFrame(rafId);
    rafId = undefined;
  }
  if (autoCloseTimer !== undefined) {
    window.clearTimeout(autoCloseTimer);
    autoCloseTimer = undefined;
  }
}

export function useAlert() {
  function closeAlert(): void {
    clearTimers();
    alertVisible.value = false;
  }

  async function showAlert(message: string): Promise<void> {
    clearTimers();
    alertVisible.value = false;
    alertKey.value += 1;
    alertMessage.value = message;

    // 等待新节点挂载后，通过双 rAF 确保浏览器先渲染初始隐藏位置，再触发下滑过渡
    await nextTick();
    rafId = window.requestAnimationFrame(() => {
      rafId = window.requestAnimationFrame(() => {
        alertVisible.value = true;
      });
    });

    autoCloseTimer = window.setTimeout(() => {
      closeAlert();
    }, 6000);
  }

  return {
    alertVisible,
    alertMessage,
    alertKey,
    showAlert,
    closeAlert
  };
}
