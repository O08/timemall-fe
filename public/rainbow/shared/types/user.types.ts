  export interface UserIdentity {
    brandId?: string;
    brandName?: string;
    avatar?: string;
    handle?: string;
    expired?: string;
    [key: string]: unknown;
  }
  
  export interface ApiResponse<T = any> {
    code: number;
    message?: string;
    user?: T;
    data?: T;
    [key: string]: any;
  }
  
export interface PrivateFriend {
  id: string;
  title: string;
  username?: string;
  avatar?: string;
  unread?: number;
  brandMark?: string;
  mark?: string;
  brandId?: string;
  [key: string]: unknown;
}

export interface PrivateMessageRecord {
  id: string;
  authorId: string;
  author: string;
  authorIcon?: string;
  createAt: string;
  msgType: 'text' | 'image' | 'attachment' | string;
  msg: string;
}

export interface PrivateMessagePage {
  current: number;
  pages: number;
  records: PrivateMessageRecord[];
}

export interface PrivateMessageResponse extends ApiResponse {
  event?: PrivateMessagePage;
  friend?: {
    records?: PrivateFriend[];
  };
  profile?: PrivateFriend;
}