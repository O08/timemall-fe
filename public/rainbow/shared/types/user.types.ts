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
  