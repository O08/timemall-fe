import axios from 'axios';
import { RefundSceneEnum, type RefundSceneType } from '../constants/tm.constant';
import type { ApiResponse, UserIdentity } from '../types/user.types';

export interface RefundRequestDto {
  scene: RefundSceneType;
  param: string;
}

export const commonApi = {
  // 用户与鉴权
  getUserInfo() {
    return axios.get('/api/v1/web_mall/me', {
      withCredentials: true
    });
  },

  logout() {
    return axios.get<ApiResponse>('/api/v1/web_mall/logout', {
      withCredentials: true
    });
  },

  // 品牌与主页信息
  getBrandProfile(brandId: string) {
    return axios.get<ApiResponse>(`/api/v1/web_mall/brand/${brandId}/profile`);
  },

  getBrandProfileByHandle(handle: string) {
    return axios.get<ApiResponse>(`/api/v1/web_mall/brand/${handle}/bio`);
  },

  fetchBrandCoreMetrics(brandId: string) {
    return axios.get<ApiResponse>(`/api/open/seller/${brandId}/statistics`);
  },

  sponsorshipOneBrand(dto: Record<string, unknown>) {
    return axios.post<ApiResponse>('/api/v1/team/sponsor/brand', dto);
  },

  // 3. 邮件通知
  sendOrderReceivingEmail(noticeType: string, orderId: string | number) {
    const dto = {
      noticeType,
      ref: JSON.stringify({ orderId })
    };
    return axios.post<ApiResponse>('/api/v1/web_mall/email_notice', dto);
  },

  // 问题反馈
  submitFeedback(issue: string, contactInfo: string, attachment?: File | null) {
    const form = new FormData();
    form.append('issue', issue);
    form.append('contactInfo', contactInfo);
    if (attachment) {
      form.append('attachment', attachment);
    }
    return axios.post<ApiResponse>('/api/v1/web_mall/feedback', form);
  },
  

  // 退款相关
  doEstudioRefund(dto: RefundRequestDto) {
    return axios.post<ApiResponse>('/api/v1/web_estudio/order/refund', dto);
  },



  virtualProductOrderRefund(orderId: string | number, term: string | number) {
    if (!orderId) return Promise.resolve(null);
    return this.doEstudioRefund({
      scene: RefundSceneEnum.VIRTUAL_ORDER,
      param: JSON.stringify({ orderId, term })
    });
  },

  physicalProductRefund(orderItemId: string | number, term: string | number, refundReason: string) {
    if (!orderItemId) return Promise.resolve(null);
    return this.doEstudioRefund({
      scene: RefundSceneEnum.PHYSICAL_ORDER_ITEM,
      param: JSON.stringify({ orderItemId, refundReason, term })
    });
  },

  subscriptionBillRefund(billId: string | number, term: string | number) {
    if (!billId) return Promise.resolve(null);
    return this.doEstudioRefund({
      scene: RefundSceneEnum.SUBSCRIPTION,
      param: JSON.stringify({ billId, term })
    });
  }
};
