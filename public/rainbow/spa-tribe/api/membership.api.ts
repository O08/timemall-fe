import axios from 'axios';
import type { ApiResponse } from '../../shared/types/user.types';
import type { SubscribeTierPayload } from '../types/membership.types';

export const membershipApi = {
    
  fetchSellingTiers(oasisId: string) {
    return axios.get<ApiResponse>('/api/v1/team/membership/selling_tier/query', {
      params: { oasisId }
    });
  },

  subscribeTier(dto: SubscribeTierPayload) {
    return axios.post<ApiResponse>('/api/v1/team/membership/selling_tier/buy', dto);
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
};
