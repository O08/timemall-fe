import { onBeforeUnmount, ref } from 'vue';

interface DelayedLoadingOptions {
  /** 超过多少毫秒才显示骨架屏，默认 150ms */
  delay?: number;
  /** 一旦显示骨架屏后，最少持续展示多少毫秒，默认 300ms */
  minDuration?: number;
}

export function useDelayedLoading(options: DelayedLoadingOptions = {}) {
  const { delay = 150, minDuration = 300 } = options;

  // 控制界面是否展示骨架屏
  const showSkeleton = ref(false);
  // 真实数据是否已加载完成
  const isFinished = ref(false);

  let delayTimer: number | null = null;
  let skeletonShownAt = 0;

  function clearDelayTimer(): void {
    if (delayTimer !== null) {
      window.clearTimeout(delayTimer);
      delayTimer = null;
    }
  }

  /** 开始请求时调用 */
  function startLoading(): void {
    clearDelayTimer();
    isFinished.value = false;
    showSkeleton.value = false;
    skeletonShownAt = 0;

    delayTimer = window.setTimeout(() => {
      showSkeleton.value = true;
      skeletonShownAt = Date.now();
    }, delay);
  }

  /** 请求结束（finally）时调用 */
  async function finishLoading(): Promise<void> {
    clearDelayTimer();

    // 如果骨架屏已经显示出来，确保它至少展示满 minDuration 再切走
    if (showSkeleton.value && skeletonShownAt > 0) {
      const elapsed = Date.now() - skeletonShownAt;
      if (elapsed < minDuration) {
        await new Promise((resolve) => setTimeout(resolve, minDuration - elapsed));
      }
    }

    showSkeleton.value = false;
    isFinished.value = true;
  }

  onBeforeUnmount(() => {
    clearDelayTimer();
  });

  return {
    showSkeleton,
    isFinished,
    startLoading,
    finishLoading
  };
}
