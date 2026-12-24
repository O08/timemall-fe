import { onBeforeUnmount, onMounted, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';

export function useDocumentTitle(title: MaybeRefOrGetter<string | undefined>): void {
  let observer: MutationObserver | null = null;
  let isMounted = false;

  function startObserver(): void {
    if (observer || !isMounted) return;
    const titleEl =
      document.querySelector('title') ?? document.head.appendChild(document.createElement('title'));
    observer = new MutationObserver(syncTitle);
    observer.observe(titleEl, { childList: true });
  }

  function stopObserver(): void {
    observer?.disconnect();
    observer = null;
  }

  function syncTitle(): void {
    const nextTitle = toValue(title);
    if (nextTitle && document.title !== nextTitle) {
      document.title = nextTitle;
    }
    // 若此前因路由跳转尝试被断开，但导航最终被取消留在了当前页，自动恢复守护
    if (isMounted && !observer) {
      startObserver();
    }
  }

  watch(() => toValue(title), syncTitle, { immediate: true });

  onMounted(() => {
    isMounted = true;
    startObserver();
  });

  onBeforeRouteLeave(stopObserver);
  onBeforeUnmount(() => {
    isMounted = false;
    stopObserver();
  });
}
