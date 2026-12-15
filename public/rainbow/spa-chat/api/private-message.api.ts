import axios from 'axios';
import type { ApiResponse,PrivateMessageResponse } from '../../shared/types/user.types';

export const privateMessageApi = {
  fetchFriends(query = '') {
    return axios.get<PrivateMessageResponse>('/api/v1/ms/private/me/event/friend/list', {
      params: { q: query }
    });
  },

  fetchFriendProfile(friendId: string) {
    return axios.get<PrivateMessageResponse>(
      `/api/v1/ms/private/user/${friendId}/profile`
    );
  },

  markAllMessagesAsRead(friendId: string) {
    return axios.put<ApiResponse>(
      `/api/v1/ms/private/me/event/friend/${friendId}/mark_as_read`
    );
  },

  deleteAllMessages(friendId: string) {
    return axios.delete<ApiResponse>(
      `/api/v1/ms/private/${friendId}/event/remove_all`
    );
  },

  recallMessage(messageId: string) {
    return axios.delete<ApiResponse>(
      `/api/v1/ms/private/me/event/${messageId}/recall_one`
    );
  },

  fetchMessages(friendId: string, current: number, size: number) {
    return axios.get<PrivateMessageResponse>(
      `/api/v1/ms/private/${friendId}/event`,
      { params: { current, size } }
    );
  },

  sendTextMessage(friendId: string, message: string, quoteMessageId?: string) {
    const body: {
      msg: string;
      msgType: 'text';
      channel?: string;
      quoteMsgId?: string;
    } = { msg: message, msgType: 'text' };
    if (quoteMessageId !== undefined) {
      body.channel = String(friendId);
      body.quoteMsgId = quoteMessageId;
    }

    return axios.put<ApiResponse>(
      `/api/v1/ms/private/${friendId}/event/storeText`,
      body
    );
  },

  sendImageMessage(friendId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    form.append('msgType', 'image');
    form.append('channel', String(friendId));
    return axios.put<ApiResponse>(
      `/api/v1/ms/private/${friendId}/event/storeImage`,
      form
    );
  },

  sendAttachment(friendId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    form.append('msgType', 'attachment');
    form.append('channel', String(friendId));
    return axios.put<ApiResponse>(
      `/api/v1/ms/private/${friendId}/event/storeAttachment`,
      form
    );
  }
};