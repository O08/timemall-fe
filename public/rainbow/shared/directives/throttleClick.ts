import type { Directive } from 'vue';
import { throttle } from 'lodash';

export const vThrottleClick: Directive<HTMLElement, () => void> = {
  mounted(el, binding) {
    if (typeof binding.value !== 'function') return;

    // 冷却时间（默认 1000ms），支持通过指令参数传值，如 v-throttle-click:2000
    const wait = Number(binding.arg) || 1000;

    // leading: true（首次点击立即执行）, trailing: false（冷却结束不再补发）
    const throttledFn = throttle(binding.value, wait, {
      leading: true,
      trailing: false
    });

    el.addEventListener('click', throttledFn);
    // 挂载到元素上方便卸载时清理
    (el as any)._throttledFn = throttledFn;
  },
  unmounted(el) {
    const fn = (el as any)._throttledFn;
    if (fn) {
      fn.cancel();
      el.removeEventListener('click', fn);
    }
  }
};
