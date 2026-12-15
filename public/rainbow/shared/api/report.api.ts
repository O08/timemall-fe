import axios from 'axios';
import type { ApiResponse } from '../types/user.types';

export interface ReportIssue {
  itemCode: string;
  item: string;
}

interface ReportOptionsResponse extends ApiResponse {
  codes?: {
    records?: ReportIssue[];
  };
}

export function getReportErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

export const reportApi = {
  fetchIssueTypes(codeType: string) {
    return axios.get<ReportOptionsResponse>('/api/v1/base/code_mapping', {
      params: { codeType, itemCode: '' },
    });
  },

  submit(formData: FormData) {
    return axios.post<ApiResponse>('/api/v1/team/dsp_case/new', formData);
  },
};
