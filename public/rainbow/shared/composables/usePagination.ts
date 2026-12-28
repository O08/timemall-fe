import { getCurrentScope, onScopeDispose, reactive } from 'vue';

type AnyRecord = Record<string, any>;

export interface PaginationInfo<
  T = any,
  R = any,
  P extends AnyRecord = AnyRecord
> {
  url: string;
  current: number;
  pages: number;
  size: number;
  records: T[];
  loading: boolean;
  initialized: boolean;
  timeout?: number; // 可选请求超时时间（毫秒），默认 15000ms
  param: P;
  urlHandler?: (info: PaginationInfo<T, R, P>) => string | void;
  paramHandler?: (info: PaginationInfo<T, R, P>) => void;
  responseHandler?: (data: R) => void;
  errorHandler?: (err: unknown) => void;
}

export type CreatePaginationOptions<
  T = any,
  R = any,
  P extends AnyRecord = AnyRecord
> = Pick<PaginationInfo<T, R, P>, 'url'> &
  Partial<Omit<PaginationInfo<T, R, P>, 'url'>>;

export interface PagerResult {
  current: number;
  prev: number | null;
  next: number | null;
  items: (number | '...')[];
}

// ============================================================================
// 模块级状态与工具函数
// ============================================================================

interface ActiveRequestEntry {
  controller: AbortController;
  reason: 'manual' | 'timeout' | null;
}

// 模块级单例映射：跨组件与 Store 共享，物理取消尚未完成的过期请求并追踪中止原因
const requestMap = new WeakMap<object, ActiveRequestEntry>();

const DEFAULT_TIMEOUT_MS = 30000;

/** 内部取消辅助函数 */
function cancelActiveRequest<T, R, P extends AnyRecord>(
  info: PaginationInfo<T, R, P>
): void {
  const entry = requestMap.get(info);
  if (entry) {
    entry.reason = 'manual';
    entry.controller.abort();
    requestMap.delete(info);
  }
  info.loading = false;
}

/**
 * 快速创建带默认状态的响应式分页对象
 * - param 业务查询条件，不包含 current / size
 * - 谁创建谁清理：仅在创建该分页实例的作用域销毁时自动清理残留请求（完美兼容 keep-alive 与多组件共享 Store）
 */
export function createPagination<
  T = any,
  R = any,
  P extends AnyRecord = AnyRecord
>(options: CreatePaginationOptions<T, R, P>): PaginationInfo<T, R, P> {
  const info = reactive({
    url: options.url,
    current: options.current ?? 1,
    pages: options.pages ?? 0,
    size: options.size ?? 10,
    records: options.records ?? [],
    loading: false,
    initialized: false,
    timeout: options.timeout ?? DEFAULT_TIMEOUT_MS,
    param: { ...(options.param as P) },
    urlHandler: options.urlHandler,
    paramHandler: options.paramHandler,
    responseHandler: options.responseHandler,
    errorHandler: options.errorHandler,
  }) as PaginationInfo<T, R, P>;

  if (getCurrentScope()) {
    onScopeDispose(() => {
      cancelActiveRequest(info);
    });
  }

  return info;
}

/** 将参数对象序列化为 URL Query 字符串（自动跳过空值，保留 0 和 false） */
function buildQueryString(param?: AnyRecord): string {
  if (!param) return '';
  const searchParams = new URLSearchParams();

  for (const [key, val] of Object.entries(param)) {
    if (val === undefined || val === null || val === '') continue;

    if (Array.isArray(val)) {
      val.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          searchParams.append(key, String(item));
        }
      });
    } else if (val instanceof Date) {
      searchParams.append(key, val.toISOString());
    } else if (typeof val === 'object') {
      searchParams.append(key, JSON.stringify(val));
    } else {
      searchParams.append(key, String(val));
    }
  }

  return searchParams.toString();
}

// ============================================================================
// 核心分页 Composable
// ============================================================================

export function usePagination() {
  /** 主动取消当前正在进行中的请求并释放加载锁（可在 onDeactivated 中按需调用） */
  const abortPage = <T, R, P extends AnyRecord>(
    info: PaginationInfo<T, R, P>
  ): void => {
    cancelActiveRequest(info);
  };

  /** 重置分页状态至初始未加载态（适用于切换部落/租户上下文，防止旧数据与空状态闪现） */
  const resetPage = <T, R, P extends AnyRecord>(
    info: PaginationInfo<T, R, P>
  ): void => {
    cancelActiveRequest(info);
    info.current = 1;
    info.pages = 0;
    info.records = [];
    info.initialized = false;
  };

  /** 统一跳转与请求执行器（单一数据源 + 物理取消竞态 + 超时控制 + 失败自动回滚） */
  const navigateTo = async <T, R, P extends AnyRecord>(
    info: PaginationInfo<T, R, P>,
    targetPage: number
  ): Promise<void> => {
    // 主动取消上一次尚未完成的旧请求（标记为 manual，静默退出不报错）
    const prevEntry = requestMap.get(info);
    if (prevEntry) {
      prevEntry.reason = 'manual';
      prevEntry.controller.abort();
    }

    const controller = new AbortController();
    const entry: ActiveRequestEntry = { controller, reason: null };
    requestMap.set(info, entry);

    // 页码正整数安全归一化与快照备份
    const safePage = Math.max(1, Math.floor(Number(targetPage) || 1));
    const prevPage = info.current;
    info.current = safePage;
    info.loading = true;

    //  执行前置拦截器（支持 urlHandler 返回临时 URL 避免污染 info.url）
    const dynamicUrl = info.urlHandler?.(info);
    const baseUrl = typeof dynamicUrl === 'string' && dynamicUrl ? dynamicUrl : info.url;
    info.paramHandler?.(info);

    const qs = buildQueryString({
      current: info.current,
      size: info.size,
      ...info.param,
    });
    const separator = baseUrl.includes('?') ? '&' : '?';
    const requestUrl = qs ? `${baseUrl}${separator}${qs}` : baseUrl;

    // 启动弱网超时定时器（区分主动取消与真实超时）
    const timeoutMs = info.timeout ?? DEFAULT_TIMEOUT_MS;
    const timeoutId =
      timeoutMs > 0
        ? window.setTimeout(() => {
            entry.reason = 'timeout';
            controller.abort();
          }, timeoutMs)
        : null;

    try {
      const res = await fetch(requestUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!res.ok) {
        const errorPayload = await res.json().catch(() => null);
        throw errorPayload ?? new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as R;
      if (requestMap.get(info) !== entry || controller.signal.aborted) return;

      info.responseHandler?.(data);
      info.initialized = true;
    } catch (err) {
      // 主动取消的旧请求直接静默退出，不回滚页码也不触发错误提示
      if (entry.reason === 'manual') {
        return;
      }

      // 请求失败、离线或超时时自动回滚页码，防止下次翻页跳过当前页
      info.current = prevPage;

      let finalError: unknown = err;
      if (entry.reason === 'timeout') {
        finalError = new Error(`请求超时（超过 ${timeoutMs}ms），请检查网络连接`);
      } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
        finalError = new Error('当前处于离线状态，请检查网络后重试');
      }

      if (info.errorHandler) {
        info.errorHandler(finalError);
      } else {
        console.error('Pagination request failed:', finalError);
      }
    } finally {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      // 仅当当前控制器仍是最新请求时才解除 loading 锁
      if (requestMap.get(info) === entry) {
        info.loading = false;
      }
    }
  };

  // --- 对外暴露的翻页动作 ---

  const pageInit = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    navigateTo(info, 1);

  const pageInitOnce = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    info.initialized || info.loading ? Promise.resolve() : pageInit(info);

  const pageGo = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>, to: number) => {
    const target = Math.floor(Number(to));
    if (!info.initialized || info.loading || info.current === target || target < 1 || target > info.pages) {
      return Promise.resolve();
    }
    return navigateTo(info, target);
  };

  const pageNext = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    !info.initialized || info.loading || info.current >= info.pages
      ? Promise.resolve()
      : navigateTo(info, info.current + 1);

  const pagePre = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    !info.initialized || info.loading || info.current <= 1
      ? Promise.resolve()
      : navigateTo(info, info.current - 1);

  const reloadPage = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    navigateTo(info, info.current);

  /** 计算分页器页码列表（支持首尾省略号） */
  const doPaging = (
    { current, pages }: Pick<PaginationInfo, 'current' | 'pages'>,
    pagerCount = 5
  ): PagerResult | null => {
    if (!current || !pages || pages < 1) return null;

    const maxButtons = Math.max(5, pagerCount);
    const prev = current > 1 ? current - 1 : null;
    const next = current < pages ? current + 1 : null;

    if (pages <= maxButtons) {
      const items = Array.from({ length: pages }, (_, i) => i + 1);
      return { current, prev, next, items };
    }

    const half = Math.floor(maxButtons / 2);
    let start = Math.max(2, current - half);
    let end = Math.min(pages - 1, current + half);

    if (current - 1 <= half) {
      end = Math.min(pages - 1, maxButtons - 1);
    }
    if (pages - current <= half) {
      start = Math.max(2, pages - maxButtons + 2);
    }

    const items: (number | '...')[] = [1];
    if (start > 2) items.push('...');
    for (let i = start; i <= end; i++) {
      items.push(i);
    }
    if (end < pages - 1) items.push('...');
    items.push(pages);

    return { current, prev, next, items };
  };

  return {
    pageInit,
    pageInitOnce,
    pageGo,
    pageNext,
    pagePre,
    reloadPage,
    abortPage,
    resetPage,
    doPaging,
  };
}
