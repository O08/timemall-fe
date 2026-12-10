import type { Directive, DirectiveBinding } from 'vue';
import { throttle } from 'lodash';

type ClickHandler = (event: MouseEvent) => void;

interface ThrottleEl extends HTMLElement {
  _throttledFn?: ReturnType<typeof throttle<ClickHandler>>;
  _latestHandler?: ClickHandler;
}

function setupThrottle(el: ThrottleEl, binding: DirectiveBinding<ClickHandler>): void {
  if (typeof binding.value !== 'function') return;

  el._latestHandler = binding.value;

  // 若已绑定过节流器，仅更新最新回调函数，不重置冷却计时器
  if (el._throttledFn) return;

  const wait = Number(binding.arg) || 1000;

  const throttledFn = throttle<ClickHandler>(
    (event: MouseEvent) => {
      if (binding.modifiers.stop) event.stopPropagation();
      if (binding.modifiers.prevent) event.preventDefault();
      el._latestHandler?.(event);
    },
    wait,
    {
      leading: true,
      trailing: false
    }
  );

  el.addEventListener('click', throttledFn);
  el._throttledFn = throttledFn;
}

//支持修饰符：额外兼容了 .stop 与 .prevent（如 v-throttle-click.stop:1500="() => ..."）。
export const vThrottleClick: Directive<ThrottleEl, ClickHandler> = {
  mounted(el, binding) {
    setupThrottle(el, binding);
  },
  updated(el, binding) {
    setupThrottle(el, binding);
  },
  unmounted(el) {
    if (el._throttledFn) {
      el._throttledFn.cancel();
      el.removeEventListener('click', el._throttledFn);
      delete el._throttledFn;
      delete el._latestHandler;
    }
  }
};
