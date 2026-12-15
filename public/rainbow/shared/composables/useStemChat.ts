import axios from 'axios';
import { computed, reactive, ref, shallowRef } from 'vue';
import type { ApiResponse } from '../types/user.types';

export interface StemChatApiResult<T> {
  data: T;
}

export interface StemChatRecord {
  id: string;
  author: string;
  createAt: string;
  msgType: string;
  msg: string;
}

export interface ChatMessagePage<TMessage extends StemChatRecord> {
  current: number;
  pages: number;
  records: TMessage[];
}

export interface StemChatMessagesResponse<TMessage extends StemChatRecord> extends ApiResponse {
  event?: {
    current: number;
    pages: number;
    records?: TMessage[];
  };
}

export interface StemChatApi<TMessage extends StemChatRecord> {
  fetchMessages(
    channel: string,
    current: number,
    size: number,
  ): Promise<StemChatApiResult<StemChatMessagesResponse<TMessage>>>;
  sendTextMessage(channel: string, message: string, quoteMessageId?: string): Promise<StemChatApiResult<ApiResponse>>;
  sendImageMessage(channel: string, file: File): Promise<StemChatApiResult<ApiResponse>>;
  sendAttachment(channel: string, file: File): Promise<StemChatApiResult<ApiResponse>>;
}

export interface StemChatOptions<TMessage extends StemChatRecord> {
  channel: string;
  api: StemChatApi<TMessage>;
  rtcPrefix?: string;
  enableRtc?: boolean;
  onMessageSent?: () => void | Promise<void>;
  sendChannelMessage?: () => void | Promise<void>;
}

interface PageLoadSetting {
  pages: number;
  current: number;
  size: number;
  defaultCurrent: number;
  defaultSize: number;
  loading: boolean;
}

interface QuoteMessage {
  id: string;
  author: string;
  msgType: string;
  msg: string;
}

const initialQuoteMessage = (): QuoteMessage => ({
  id: '',
  author: '',
  msgType: '',
  msg: '{}',
});

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiResponse>(error)) {
    return error.response?.data?.message || error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

function orderAndDeduplicateMessages<TMessage extends StemChatRecord>(messages: TMessage[]): TMessage[] {
  const uniqueMessages = new Map<string, TMessage>();
  messages.forEach((message) => uniqueMessages.set(String(message.id), message));
  return [...uniqueMessages.values()].sort(
    (first, second) => new Date(first.createAt).getTime() - new Date(second.createAt).getTime()
  );
}

export function useStemChat<TMessage extends StemChatRecord>({
  channel,
  api,
  rtcPrefix,
  enableRtc = false,
  onMessageSent,
  sendChannelMessage,
}: StemChatOptions<TMessage>) {
  const initMsgLoaded = ref(false);
  const isSending = ref(false);
  const isUploadingAttachment = ref(false);
  const errorMessage = ref('');
  const eventRecords = shallowRef<TMessage[]>([]);
  const pageLoadSetting = reactive<PageLoadSetting>({
    pages: 0,
    current: 1,
    size: 20,
    defaultCurrent: 1,
    defaultSize: 20,
    loading: false,
  });
  const quoteMsg = ref<QuoteMessage>(initialQuoteMessage());
  const maxSize = 6;
  const maxAttachmentSize = 20;
  const accept = 'png,gif,jpg,jpeg';
  let messageRequestGeneration = 0;

  const messages = computed(() => eventRecords.value);
  const currentPage = computed(() => pageLoadSetting.current);
  const totalPages = computed(() => pageLoadSetting.pages);
  const isInitialLoading = computed(() => !initMsgLoaded.value);
  const isLoadingOlder = computed(() => pageLoadSetting.loading);

  const rtcSetting = computed(() => {
    if (!enableRtc || !channel) {
      return {};
    }

    return {
      channel: `${rtcPrefix || ''}${channel}`,
      channelMessageFallback: () => {
        void fetchLatest().catch((error: unknown) => {
          console.error('RTC 消息同步失败:', error);
        });
      },
    };
  });

  function reportError(error: unknown): never {
    errorMessage.value = getErrorMessage(error);
    throw error;
  }

  function ensureSuccess(response: ApiResponse): void {
    if (response.code !== 200) {
      throw new Error(response.message || '聊天操作失败');
    }
  }

  function mergeMessages(incoming: TMessage[], preferExisting = false): void {
    const messages = preferExisting
      ? [...incoming, ...eventRecords.value]
      : [...eventRecords.value, ...incoming];
    eventRecords.value = orderAndDeduplicateMessages(messages);
  }

  async function retrieveMessages(current: number, size: number): Promise<ChatMessagePage<TMessage>> {
    const { data } = await api.fetchMessages(channel, current, size);
    if (data.code !== 200 || !data.event) {
      throw new Error(data.message || '消息列表加载失败');
    }
    return {
      current: data.event.current,
      pages: data.event.pages,
      records: data.event.records || [],
    };
  }

  async function initialize(): Promise<void> {
    const generation = ++messageRequestGeneration;
    initMsgLoaded.value = false;
    errorMessage.value = '';
    pageLoadSetting.current = pageLoadSetting.defaultCurrent;
    pageLoadSetting.pages = 0;
    pageLoadSetting.loading = false;
    eventRecords.value = [];

    try {
      if (!channel) {
        return;
      }
      const page = await retrieveMessages(pageLoadSetting.defaultCurrent, pageLoadSetting.defaultSize);
      if (generation !== messageRequestGeneration) {
        return;
      }
      pageLoadSetting.current = page.current;
      pageLoadSetting.pages = page.pages;
      mergeMessages(page.records, true);
    } catch (error) {
      if (generation === messageRequestGeneration) {
        reportError(error);
      }
    } finally {
      if (generation === messageRequestGeneration) {
        initMsgLoaded.value = true;
      }
    }
  }

  async function fetchLatest(): Promise<void> {
    const generation = messageRequestGeneration;
    errorMessage.value = '';
    try {
      const page = await retrieveMessages(1, 5);
      if (generation !== messageRequestGeneration) {
        return;
      }
      pageLoadSetting.pages = page.pages;
      mergeMessages(page.records);
    } catch (error) {
      if (generation === messageRequestGeneration) {
        reportError(error);
      }
    }
  }

  async function loadOlder(): Promise<TMessage[]> {
    if (
      pageLoadSetting.loading
      || pageLoadSetting.current >= pageLoadSetting.pages
    ) {
      return [];
    }

    const generation = messageRequestGeneration;
    pageLoadSetting.loading = true;
    errorMessage.value = '';
    try {
      const nextPage = pageLoadSetting.current + 1;
      const page = await retrieveMessages(nextPage, pageLoadSetting.size);
      if (generation !== messageRequestGeneration) {
        return [];
      }
      const olderMessages = page.records;
      pageLoadSetting.current = page.current;
      pageLoadSetting.pages = page.pages;
      mergeMessages(olderMessages, true);
      return olderMessages;
    } catch (error) {
      if (generation === messageRequestGeneration) {
        reportError(error);
      }
      return [];
    } finally {
      if (generation === messageRequestGeneration) {
        pageLoadSetting.loading = false;
      }
    }
  }

  async function finishSuccessfulSend(): Promise<void> {
    if (enableRtc) {
      await sendChannelMessage?.();
    }

    try {
      await fetchLatest();
    } catch (error) {
      console.error('发送后刷新私信失败:', error);
    }

    await onMessageSent?.();
  }

  async function sendWithStatus(
    busyState: { value: boolean },
    request: () => Promise<ApiResponse>,
    onSuccess?: () => void,
  ): Promise<boolean> {
    busyState.value = true;
    errorMessage.value = '';
    try {
      const response = await request();
      ensureSuccess(response);
      onSuccess?.();
      await finishSuccessfulSend();
      return true;
    } catch (error) {
      reportError(error);
    } finally {
      busyState.value = false;
    }
  }

  function sendText(message: string): Promise<boolean> {
    if (!channel || !message.trim() || isSending.value) {
      return Promise.resolve(false);
    }
    return sendWithStatus(
      isSending,
      async () => (await api.sendTextMessage(channel, message)).data,
    );
  }

  function sendMarkupText(markup: string, textContent: string): Promise<boolean> {
    if (!channel || !textContent.trim() || isSending.value) {
      return Promise.resolve(false);
    }
    return sendWithStatus(
      isSending,
      async () => (await api.sendTextMessage(channel, markup, quoteMsg.value.id)).data,
      clearQuote,
    );
  }

  function sendImage(file: File): Promise<boolean> {
    if (!channel || isSending.value) {
      return Promise.resolve(false);
    }
    return sendWithStatus(
      isSending,
      async () => (await api.sendImageMessage(channel, file)).data,
    );
  }

  function sendAttachment(file: File): Promise<boolean> {
    if (!channel || isUploadingAttachment.value) {
      return Promise.resolve(false);
    }
    return sendWithStatus(
      isUploadingAttachment,
      async () => (await api.sendAttachment(channel, file)).data,
    );
  }

  function setQuote(message: TMessage): void {
    quoteMsg.value = {
      id: String(message.id),
      author: message.author,
      msgType: message.msgType,
      msg: message.msg,
    };
  }

  function clearQuote(): void {
    quoteMsg.value = initialQuoteMessage();
  }

  function formatMessage(message: string | null | undefined): string {
    return message ? message.replace(/<br>/g, '') : '';
  }

  function removeMessage(messageId: string): void {
    eventRecords.value = eventRecords.value.filter((message) => String(message.id) !== messageId);
  }

  function validateImageFile(file: File): string[] {
    const validationErrors: string[] = [];
    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    if (!accept.split(',').includes(extension)) {
      validationErrors.push(`图片格式应为：${accept}`);
    }
    if (!isFileSizeValid(file.size / 1024 / 1024, maxSize)) {
      validationErrors.push(`图片大小应小于 ${maxSize} MB`);
    }
    return validationErrors;
  }

  function validateImageDimensions(width: number, height: number): string | null {
    if (width < 1 || height < 1 || width >= 4096 || height >= 4096 || width * height >= 9437184) {
      return '图片必须至少为 1 x 1 像素，单边长度不能超过 4096 像素，且总像素不能超过 9437184。';
    }
    return null;
  }

  function validateAttachmentFile(file: File): string[] {
    if (!isFileSizeValid(file.size / 1024 / 1024, maxAttachmentSize)) {
      return [`文件大小应小于 ${maxAttachmentSize} MB`];
    }
    return [];
  }

  function isFileSizeValid(fileSize: number, maxFileSize: number): boolean {
    return fileSize <= maxFileSize;
  }

  return {
    accept,
    errorMessage,
    isInitialLoading,
    isLoadingOlder,
    isSending,
    isUploadingAttachment,
    maxSize,
    maxAttachmentSize,
    messages,
    currentPage,
    totalPages,
    quoteMsg,
    rtcSetting,
    initialize,
    fetchLatest,
    loadOlder,
    sendText,
    sendMarkupText,
    sendImage,
    sendAttachment,
    setQuote,
    clearQuote,
    formatMessage,
    removeMessage,
    validateImageFile,
    validateImageDimensions,
    validateAttachmentFile,
  };
}
