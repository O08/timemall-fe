import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

export interface SseMessage {
  scene?: string;
  from?: string;
  [key: string]: unknown;
}

export const PRIVATE_SSE_MESSAGE_EVENT = 'private-sse-message';

export type SseConnectionState = 'connecting' | 'connected' | 'disconnected' | 'unsupported';

type SseMessageHandler = (message: SseMessage) => void | Promise<void>;

interface SseBroadcastPacket {
  type: 'message' | 'state' | 'sync-request';
  payload?: SseMessage;
  state?: SseConnectionState;
}

const SSE_CHANNEL_NAME = 'private-sse-channel';
const SSE_LOCK_NAME = 'private-sse-leader-lock';

// ================= 模块级共享单例状态 =================
const connectionState = ref<SseConnectionState>('connecting');
const subscribers: SseMessageHandler[] = [];

let activeConsumers = 0;
let isStarted = false;
let source: EventSource | null = null;
let channel: BroadcastChannel | null = null;
let connectTimer: number | null = null;
let isLeader = false;
let releaseLock: (() => void) | null = null;
let isLifecycleBound = false;

async function notifySubscribers(message: SseMessage): Promise<void> {
  const currentSubscribers = [...subscribers];
  await Promise.allSettled(
    currentSubscribers.map(async (handler) => {
      try {
        await handler(message);
      } catch (error) {
        console.error('处理 SSE 消息失败:', error);
      }
    })
  );
}

function connectAsLeader(): void {
  if (!isStarted || activeConsumers <= 0) return;
  isLeader = true;
  connectionState.value = 'connecting';

  // 错峰 100ms 建连，防止前一个主窗口的 /sse/close 请求晚于新窗口的 /connect 到达后端
  connectTimer = window.setTimeout(() => {
    connectTimer = null;
    if (!isStarted || activeConsumers <= 0 || !isLeader) return;

    source = new EventSource('/api/v1/ms/sse/connect');

    source.onopen = () => {
      connectionState.value = 'connected';
      channel?.postMessage({ type: 'state', state: 'connected' } satisfies SseBroadcastPacket);
    };

    source.onerror = () => {
      if (!source) return;
      const nextState: SseConnectionState =
        source.readyState === EventSource.CLOSED ? 'disconnected' : 'connecting';
      connectionState.value = nextState;
      channel?.postMessage({ type: 'state', state: nextState } satisfies SseBroadcastPacket);
    };

    source.addEventListener('message', async (event: MessageEvent<string>) => {
      let message: SseMessage;
      try {
        message = JSON.parse(event.data) as SseMessage;
      } catch (error) {
        console.error('解析 SSE 消息失败:', error);
        return;
      }

      // 广播给其他标签页/PWA窗口
      channel?.postMessage({ type: 'message', payload: message } satisfies SseBroadcastPacket);
      // 通知当前标签页内的所有订阅组件
      await notifySubscribers(message);
    });
  }, 100);
}

function teardownSingleton(): void {
  if (!isStarted) return;
  isStarted = false;

  if (connectTimer !== null) {
    window.clearTimeout(connectTimer);
    connectTimer = null;
  }

  if (isLeader) {
    isLeader = false;
    if (source) {
      source.onopen = null;
      source.onerror = null;
      source.close();
      source = null;

      void fetch('/api/v1/ms/sse/close', { keepalive: true }).catch((error: unknown) => {
        console.error('关闭 SSE 会话失败:', error);
      });
    }
    releaseLock?.();
    releaseLock = null;
  }

  channel?.close();
  channel = null;
  connectionState.value = 'disconnected';
}

function handlePageHide(): void {
  // 仅断开底层连接，保留 activeConsumers 和 subscribers 以便 bfcache 后退时恢复
  teardownSingleton();
}

function handlePageShow(event: PageTransitionEvent): void {
  // 从浏览器往返缓存（bfcache）恢复且仍有活跃订阅组件时，自动重建连接
  if (event.persisted && activeConsumers > 0) {
    startSingleton();
  }
}

function bindPageLifecycle(): void {
  if (isLifecycleBound) return;
  window.addEventListener('pagehide', handlePageHide);
  window.addEventListener('pageshow', handlePageShow);
  isLifecycleBound = true;
}

function unbindPageLifecycle(): void {
  if (!isLifecycleBound) return;
  window.removeEventListener('pagehide', handlePageHide);
  window.removeEventListener('pageshow', handlePageShow);
  isLifecycleBound = false;
}

function startSingleton(): void {
  if (isStarted || activeConsumers <= 0) return;

  if (!window.EventSource) {
    connectionState.value = 'unsupported';
    console.error('当前浏览器不支持 SSE');
    return;
  }

  isStarted = true;
  bindPageLifecycle();

  if (navigator.locks && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(SSE_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<SseBroadcastPacket>) => {
      const packet = event.data;
      if (!packet) return;

      if (isLeader) {
        if (packet.type === 'sync-request') {
          channel?.postMessage({ type: 'state', state: connectionState.value } satisfies SseBroadcastPacket);
        }
        return;
      }

      if (packet.type === 'message' && packet.payload) {
        void notifySubscribers(packet.payload);
      } else if (packet.type === 'state' && packet.state) {
        connectionState.value = packet.state;
      }
    };

    void navigator.locks.request(SSE_LOCK_NAME, () => {
      if (!isStarted || activeConsumers <= 0) return;
      connectAsLeader();
      return new Promise<void>((resolve) => {
        releaseLock = resolve;
      });
    });

    channel.postMessage({ type: 'sync-request' } satisfies SseBroadcastPacket);
  } else {
    connectAsLeader();
  }
}

// ================= 对外暴露的 Hook =================
export function useSse(
  onMessage?: SseMessageHandler
): { connectionState: Ref<SseConnectionState> } {
  onMounted(() => {
    if (onMessage) {
      subscribers.push(onMessage);
    }

    activeConsumers += 1;
    if (activeConsumers === 1) {
      startSingleton();
    }
  });

  onBeforeUnmount(() => {
    if (onMessage) {
      const index = subscribers.indexOf(onMessage);
      if (index !== -1) {
        subscribers.splice(index, 1);
      }
    }

    activeConsumers = Math.max(0, activeConsumers - 1);
    if (activeConsumers === 0) {
      teardownSingleton();
      unbindPageLifecycle();
    }
  });

  return { connectionState };
}
