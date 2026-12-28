import axios from 'axios';
import type { ApiResponse } from '../types/user.types';

export interface OasisChannelItem {
  oasisChannelId: string | number;
  [key: string]: unknown;
}

export interface JoinOasisDto {
  oasisId: string | number;
  privateCode?: string;
}

export const oasisApi = {
  followOasis(oasisId: string, privateCode = '') {
    const dto: JoinOasisDto = { oasisId, privateCode };
    return axios.put<ApiResponse>(
      `/api/v1/team/be_oasis_member?oasisId=${oasisId}&privateCode=${privateCode}`,
      dto
    );
  },

  getAListOfInvitedOases(brandId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/invitedOases?brandId=${brandId}`);
  },

  getAListOfJoinedOases(q = '') {
    return axios.get<ApiResponse>(`/api/v1/team/joinedOases?q=${q}`);
  },

  getCreatedOases(brandId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/shareOasis?brandId=${encodeURIComponent(brandId)}`);
  },

  fetchOasisChannelList(oasisId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/oasis/${oasisId}/oasis_channel/list`);
  },
  sortOasisChannels(oasisId: string, sortJson: string) {
    return axios.put<ApiResponse>('/api/v1/team/oasis/channel/sort', { oasisId, sortJson });
  },
  removeOasisChannel(oasisChannelId: string) {
    return axios.delete<ApiResponse>(`/api/v1/team/oasis/channel/${oasisChannelId}/remove`);
  },
  getOasisAppList() {
    return axios.get<ApiResponse>('/api/v1/team/oasis/app/list');
  },
  installOasisApp(oasisId: string, appId: string) {
    return axios.post<ApiResponse>('/api/v1/team/oasis/app/get', { oasisId, appId });
  },

  // 公告与设置
  getAnnounce(oasisId: string, oasisHandle: string, solution: string) {
    const params = new URLSearchParams({
      solution,
      oasisId: String(oasisId),
      oasisHandle
    }).toString();
    return axios.get<ApiResponse>(`/api/v1/team/oasis/announce?${params}`);
  },

  loadAnnounce(oasisId: string) {
    return this.getAnnounce(oasisId, '', '1');
  },

  loadAnnounceUsingId(oasisId: string) {
    return this.getAnnounce(oasisId, '', '1');
  },

  loadAnnounceUsingHandle(handle: string) {
    return this.getAnnounce('', handle, '2');
  },

  putAnnounce(oasisId: string, file: File | Blob) {
    const fd = new FormData();
    fd.append('file', file);
    return axios.put<ApiResponse>(`/api/v1/team/oasis/${oasisId}/announce`, fd);
  },

  oasisSetting(dto: Record<string, unknown>) {
    return axios.put<ApiResponse>('/api/v1/team/oasis/setting', dto);
  },

  putAvatar(oasisId: string, file: File | Blob) {
    const fd = new FormData();
    fd.append('file', file);
    return axios.put<ApiResponse>(`/api/v1/team/oasis/${oasisId}/avatar`, fd);
  },
  //  成员邀请与权限
  inviteBrand(brandId: string, oasisId: string) {
    return axios.put<ApiResponse>('/api/v1/team/invite', { oasisId, brandId });
  },

  fetchFriendListNotInOasis(q: string, oasisId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/oasis/friends?q=${q}&oasisId=${oasisId}`);
  },

  doFetchOasisRoles(oasisId: string, q = '') {
    return axios.get<ApiResponse>(`/api/v1/team/oasis/role?q=${q}&oasisId=${oasisId}`);
  },

  fetchUserCtaInfo(oasisId: string, userId: string) {
    return axios.get<ApiResponse>(`/api/v1/app/oasis/${oasisId}/user/${userId}/cta_info`);
  },

  muteUser(channel: string, userId: string) {
    return axios.put<ApiResponse>(`/api/v1/app/oasis/${channel}/user/${userId}/mute`, {});
  },

  unmuteUser(channel: string, userId: string) {
    return axios.put<ApiResponse>(`/api/v1/app/oasis/${channel}/user/${userId}/unmute`, {});
  },

  // 财务、快捷链接与权益
  topUptoOasis(amount: string | number, oasisId: string) {
    return axios.post<ApiResponse>('/api/v1/team/top_up_to_oasis', { amount, oasisId });
  },

  adminWithdraw(amount: number | string, oasisId: string) {
    return axios.put<ApiResponse>('/api/v1/team/oasis/admin_withdraw', {
      amount,
      oasisId
    });
  },
  getBrandPointInOasis(oasisId: string, brandId: string) {
    return axios.get<ApiResponse>(
      `/api/v1/team/point_in_oasis?oasisId=${oasisId}&brandId=${brandId}`
    );
  },

  collectAccount(amount: number | string, oasisId: string) {
    return axios.put<ApiResponse>('/api/v1/team/oasis/collect_account', {
      amount,
      oasisId
    });
  },
  unfollowOasis(oasisId: string) {
    return axios.delete<ApiResponse>(`/api/v1/team/oasis/unfollow?oasisId=${oasisId}`);
  },

  fetchOasisValueIndex(oasisId: string) {
    return axios.get<ApiResponse>('/api/v1/team/oasis_value_index', { params: { oasisId } });
  },

  calculateOasisIndex(oasisId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/oasis/${oasisId}/cal_index`);
  },

  fetchOasisMembers(oasisId: string, q = '') {
    return axios.get<ApiResponse>('/api/v1/team/member', { params: { oasisId, q } });
  },

  fetchMembershipOrders(oasisId: string, q = '') {
    return axios.get<ApiResponse>('/api/v1/team/membership/open_order/list', {
      params: { current: 1, size: 100, oasisId, q }
    });
  },

  fetchMembershipOrderDetail(orderId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/membership/open_order/${orderId}/detail`);
  },

  refundMembershipOrder(dto: { orderId: string; term: string }) {
    return axios.post<ApiResponse>('/api/v1/team/membership/open_order/refund', dto);
  },

  retrieveOasisFinInfo(oasisId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/oasis_finance_board?oasisId=${oasisId}`);
  },

  retrieveBrandFinInfo() {
    return axios.get<ApiResponse>('/api/v1/team/finance_board');
  },

  fetchFastLinks(id: string) {
    return axios.get<ApiResponse>(`/api/v1/oasis/${id}/fast_link`);
  },

  loadOasisLatestPeriodEquitySummary(oasisId: string) {
    return axios.get<ApiResponse>(`/api/v1/team/oasis/${oasisId}/equity/latest_period/summary`);
  },
  getAlipayAccounts() {
    return axios.get<ApiResponse>('/api/v1/team/alipayAccounts');
  },

  addNewAlipayAccount(payeeAccount: string, payeeRealName: string) {
    return axios.put<ApiResponse>('/api/v1/team/addAlipayAccount', {
      payeeAccount,
      payeeRealName
    });
  },

  deleteAlipayAccount(accountId: string) {
    return axios.delete<ApiResponse>(`/api/v1/team/delAlipayAccount?id=${accountId}`);
  },

  withdrawToAlipayAccount(amount: string, toAccountId: string) {
    return axios.post<ApiResponse>('/api/v1/team/withdraw_to_alipay', {
      amount,
      toAccountId
    });
  },
  acceptOasisInvitation(joinId: string) {
    return axios.put<ApiResponse>('/api/v1/team/acceptOasisInvitation', null, {
      params: { id: joinId }
    });
  },
  removeOasisInvitation(joinId: string) {
    return axios.delete<ApiResponse>(`/api/v1/team/oasis_join/${joinId}/remove`);
  },
  
  createOasis(dto: { title: string; subTitle: string }) {
    return axios.post<ApiResponse>('/api/v1/team/oasis/new', dto);
  },

  updateOasisBase(dto: { title: string; subTitle: string; oasisId: string }) {
    return axios.put<ApiResponse>('/api/v1/team/oasis/general', dto);
  },

  uploadOasisAvatar(oasisId: string, file: File) {
    const form = new FormData();
    form.append('oasisId', oasisId);
    form.append('file', file);
    return axios.put<ApiResponse>('/api/v1/team/oasis/avatar', form);
  },

  uploadOasisAnnounce(oasisId: string, file: File) {
    const form = new FormData();
    form.append('oasisId', oasisId);
    form.append('file', file);
    return axios.put<ApiResponse>('/api/v1/team/oasis/announce', form);
  },

  updateOasisRisk(dto: { risk: string; oasisId: string }) {
    return axios.put<ApiResponse>('/api/v1/team/risk', dto);
  },

  markOasis(oasisId: string, mark: string) {
    const form = new FormData();
    form.append('oasisId', oasisId);
    form.append('mark', mark);
    return axios.put<ApiResponse>('/api/v1/team/oasis/mark', form);
  }
};
