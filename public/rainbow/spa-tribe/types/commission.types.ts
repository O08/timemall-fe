import { CommissionTag } from '../../shared/constants/tm.constant';

export interface CommissionItem {
  id: string;
  title: string;
  bonus: number | string;
  sow: string;
  deliveryCycle?: number | string;
  tag: string;
  founderName?: string;
  addDate?: string;
  workerName?: string;
}

export interface CommissionQueryParams {
  q: string;
  tag: string;
  sort: string;
  filter: string;
  oasisId: string;
  worker: string;
  current: number;
  size: number;
}

export interface CommissionPageData {
  size: number;
  current: number;
  total: number;
  pages: number;
  records: CommissionItem[];
}

export const COMMISSION_TAG_LABEL: Record<string, string> = {
  [CommissionTag.CREATED]: '待审核',
  [CommissionTag.ACCEPT]: '履约中',
  [CommissionTag.DENY]: '已拒绝',
  [CommissionTag.FINISH]: '已交付',
  [CommissionTag.ABOLISH]: '已废除',
  [CommissionTag.ADD_TO_NEED_POOL]: '派发中',
  [CommissionTag.FIND_NEW_SUPPLIER]: '退回派发中'
};

