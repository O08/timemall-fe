import axios from 'axios';
import type { CommissionPageData, CommissionQueryParams } from '../types/commission.types';
import type { ApiResponse } from '../../shared/types/user.types';

export const commissionApi = {
  fetchCommissionPage(params: CommissionQueryParams) {
    return axios.get<ApiResponse<CommissionPageData>>('/api/v1/team/commission', { params });
  },

  createCommission(dto: {
    oasisId: string;
    title: string;
    bonus: string | number;
    sow: string;
    deliveryCycle: string | number;
  }) {
    return axios.put<ApiResponse>('/api/v1/team/commission', dto);
  },

  acceptCommission(dto: { oasisId: string; commissionId: string; brandId: string }) {
    return axios.put<ApiResponse>('/api/v1/team/commission/accept', dto);
  },

  examineCommission(dto: { commissionId: string; tag: string }) {
    return axios.put<ApiResponse>('/api/v1/team/commission/examine', dto);
  },

  updateCommission(dto: { id: string; title: string; bonus: string | number; sow: string }) {
    return axios.put<ApiResponse>('/api/v1/team/commission/change', dto);
  },

  deleteCommission(id: string) {
    return axios.delete<ApiResponse>(`/api/v1/team/commission/${id}/del`);
  }
};
