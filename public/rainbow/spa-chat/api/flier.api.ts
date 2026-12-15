import axios from 'axios';
import type { ApiResponse } from '../../shared/types/user.types';

export interface FlierRecord {
  flierId: string;
  flierCopyId: string;
  contentLink: string;
  title: string;
  description?: string;
  authorBrandId: string;
  authorUserId: string;
  authorAvatar?: string;
  ctaLink?: string;
  likes: number | string;
  hasLike?: string;
  hasClickCta?: string;
}

export interface FlierListResponse extends ApiResponse {
  flier?: {
    size: number;
    current: number;
    pages: number;
    records: FlierRecord[];
  };
}

export type FlierInteractEvent = 'receiver_like' | 'receiver_cta_click';

export const FLIER_LIST_URL = '/api/v1/web_estudio/receiver/flier/query';

export function getFlierErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

export const flierApi = {
  interact(flierId: FlierRecord['flierId'], event: FlierInteractEvent) {
    return axios.post<ApiResponse>('/api/v1/web_estudio/flier/interact', {
      flierId,
      event,
    });
  },

  deleteCopy(flierCopyId: FlierRecord['flierCopyId']) {
    return axios.delete<ApiResponse>(
      `/api/v1/web_estudio/flier/copy${encodeURIComponent(String(flierCopyId))}/remove`
    );
  },
};
