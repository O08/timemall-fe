import { reactive } from 'vue';

type AnyRecord = Record<string, any>;

export type PaginationParams<P extends AnyRecord = AnyRecord> = {
  current: number;
  size: number;
} & P;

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
  param: PaginationParams<P>;
  urlHandler?: (info: PaginationInfo<T, R, P>) => void;
  paramHandler?: (info: PaginationInfo<T, R, P>) => void;
  responseHandler?: (data: R) => void;
  errorHandler?: (err: unknown) => void;
}

export interface PagerResult {
  current: number;
  prev: number | null;
  next: number | null;
  items: (number | '...')[];
}

// ============================================================================
// 工厂函数 & 工具函数
// ============================================================================

/** 快速创建带默认状态的响应式分页对象 */
export function createPagination<
  T = any,
  R = any,
  P extends AnyRecord = AnyRecord
>(
  options: Pick<PaginationInfo<T, R, P>, 'url'> &
    Partial<Omit<PaginationInfo<T, R, P>, 'url'>>
): PaginationInfo<T, R, P> {
  const size = options.size ?? 10;

  return reactive({
    url: options.url,
    current: options.current ?? 1,
    pages: options.pages ?? 1,
    size,
    records: options.records ?? [],
    loading: false,
    initialized: false,
    param: {
      current: 1,
      size,
      ...(options.param as P),
    },
    urlHandler: options.urlHandler,
    paramHandler: options.paramHandler,
    responseHandler: options.responseHandler,
    errorHandler: options.errorHandler,
  }) as PaginationInfo<T, R, P>;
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
//  核心分页 Composable
// ============================================================================

export function usePagination() {
  /** 执行前置拦截器（动态修改 URL 或请求参数） */
  const interceptor = <T, R, P extends AnyRecord>(
    info: PaginationInfo<T, R, P>
  ): void => {
    info.urlHandler?.(info);
    info.paramHandler?.(info);
  };

  /** 发起数据请求（内置防连击锁与初始化标记） */
  const pageDataSource = async <T, R, P extends AnyRecord>(
    info: PaginationInfo<T, R, P>
  ): Promise<void> => {
    if (info.loading) return;

    info.loading = true;
    const qs = buildQueryString(info.param);
    const separator = info.url.includes('?') ? '&' : '?';
    const requestUrl = qs ? `${info.url}${separator}${qs}` : info.url;

    try {
      const res = await fetch(requestUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!res.ok) throw res;

      const data = (await res.json()) as R;
      info.responseHandler?.(data);
      // 仅在请求成功解析后标记为已初始化，失败时允许 pageInitOnce 重试
      info.initialized = true;
    } catch (err) {
      if (info.errorHandler) {
        info.errorHandler(err);
      } else {
        console.error('Request Failed or Server Error:', err);
      }
    } finally {
      info.loading = false;
    }
  };

  /** 完整请求流：拦截器 -> 请求数据源 */
  const processflow = <T, R, P extends AnyRecord>(
    info: PaginationInfo<T, R, P>
  ): Promise<void> => {
    if (info.loading) return Promise.resolve();
    interceptor(info);
    return pageDataSource(info);
  };

  /** 内部统一跳转辅助函数 */
  const navigateTo = <T, R, P extends AnyRecord>(
    info: PaginationInfo<T, R, P>,
    targetPage: number
  ): Promise<void> => {
    if (info.loading) return Promise.resolve();
    info.param.current = targetPage;
    info.param.size = info.size;
    return processflow(info);
  };

  // --- 对外暴露的翻页动作 ---

  const pageInit = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    navigateTo(info, 1);

  const pageInitOnce = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    info.initialized || info.loading ? Promise.resolve() : pageInit(info);

  const pageGo = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>, to: number) => {
    if (info.current === to || to < 1 || to > info.pages) return Promise.resolve();
    return navigateTo(info, to);
  };

  const pageNext = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    info.current >= info.pages ? Promise.resolve() : navigateTo(info, info.current + 1);

  const pagePre = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    info.current <= 1 ? Promise.resolve() : navigateTo(info, info.current - 1);

  const reloadPage = <T, R, P extends AnyRecord>(info: PaginationInfo<T, R, P>) =>
    navigateTo(info, info.current);

  /** 计算分页器页码列表 */
  const doPaging = (
    { current, pages }: Pick<PaginationInfo, 'current' | 'pages'>,
    pagerCount = 5
  ): PagerResult | null => {
    if (!current || !pages || pagerCount < 1) return null;

    const halfWindow = Math.floor(pagerCount / 2);
    const rightBound = Math.max(current + halfWindow, pagerCount);
    const endPage = Math.min(pages, rightBound);

    let startPage = Math.max(current - halfWindow, 1);
    if (current >= pagerCount && endPage - startPage + 1 < pagerCount) {
      startPage = endPage - pagerCount + 1;
    }

    const prev = current === 1 ? null : current - 1;
    const next = current === pages ? null : current + 1;
    const items: (number | '...')[] = [ 1 ];

    if (current === 1 && endPage === 1) {
      return { current, prev, next, items };
    }

    for (let page = Math.max(startPage, 2); page <= endPage; page++) {
      items.push(page);
    }

    if (items.length > pagerCount) {
      items[1] = '...';
    }

    return { current, prev, next, items };
  };

  return {
    pageInit,
    pageInitOnce,
    pageGo,
    pageNext,
    pagePre,
    reloadPage,
    pageDataSource,
    interceptor,
    processflow,
    doPaging,
  };
}
