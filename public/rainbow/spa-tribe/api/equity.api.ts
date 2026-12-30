import axios from 'axios';
import type { ApiResponse } from '../../shared/types/user.types';
import type { BuyEquityPayload } from '../types/equity.types';

export const equityApi = {
  fetchLatestEquityInfo(oasisId: string) {
    return axios.get<ApiResponse>(
      `/api/v1/team/oasis/${oasisId}/equity/latest_period/sponsorship/info`
    );
  },

  buyEquity(dto: BuyEquityPayload) {
    return axios.post<ApiResponse>(
      '/api/v1/team/oasis/equity/latest_period/sponsorship/buy',
      dto
    );
  },

  fetchSponsorEquityOrders(params: { oasisId: string; current?: number; size?: number }) {
    return axios.get<ApiResponse>('/api/v1/team/oasis/equity/orders/sponsor/query', {
      params: { current: 1, size: 20, ...params }
    });
  },

  writeOffEquityOrder(orderId: string) {
    return axios.post<ApiResponse>(`/api/v1/team/oasis/equity/orders/${orderId}/write_off`, {});
  }
};
