export const PriceSbu = new Map<string, string>([
    ['second', '秒'],
    ['minute', '分钟'],
    ['hour', '小时'],
    ['day', '天'],
    ['week', '周'],
    ['month', '月'],
    ['quarter', '季度'],
    ['year', '年']
  ]);
  
  export const CellStatus = {
    Draft: 1,
    Online: 2,
    Offline: 3
  } as const;
  
  export const ProductStatus = {
    Draft: '1',
    Online: '2',
    Offline: '3'
  } as const;
  
  export const WorkflowStatus = {
    InQueue: 1,
    Auditing: 2,
    Audited: 3,
    Starred: 4,
    Suspend: 5,
    Paused: 6,
    Finish: 7
  } as const;
  
  export const BillStatus = {
    Created: 1,
    Pending: 2,
    Paid: 3
  } as const;
  
  export const OasisMark = {
    CREATED: '1',
    PUBLISH: '2'
  } as const;
  
  export const CommissionTag = {
    CREATED: '1',
    ACCEPT: '2',
    DENY: '3',
    FINISH: '4',
    ABOLISH: '5',
    ADD_TO_NEED_POOL: '6',
    FIND_NEW_SUPPLIER: '7'
  } as const;
  
  export const EventFeedScene = {
    POD: 'pod',
    STUDIO: 'studio'
  } as const;
  
  export const EventFeedMark = {
    CREATED: 'created',
    PROCESSED: 'processed'
  } as const;
  
  export const EventFeedCode = {
    UPDATE_EVENT_FEED_MARK: 'n-0001',
    SEND_STUDIO_MESSAGE_NOTICE: 'n-0002',
    SEND_POD_MESSAGE_NOTICE: 'n-0003'
  } as const;
  
  export const CommercialPaperTag = {
    CREATED: '1',
    PUBLISH: '2',
    OFFLINE: '3',
    END: '4',
    DELIVERING: '5',
    CLOSED: '6'
  } as const;
  
  export const CommercialPaperDeliverTag = {
    CREATED: '1',
    REVISION: '2',
    DELIVERED: '3'
  } as const;
  
  export const MpsTag = {
    CREATED: '1',
    PUBLISH: '2',
    OFFLINE: '3',
    END: '4'
  } as const;
  
  export const MpsType = {
    FROM_MILLSTONE: '1',
    FROM_TEMPLATE: '2',
    FAST: '3'
  } as const;
  
  export const MpsChainTag = {
    PUBLISH: '1',
    OFFLINE: '2'
  } as const;
  
  export const EmailNoticeEnum = {
    CELL_ORDER_RECEIVING: 'cell_order_receiving',
    CELL_PLAN_ORDER_RECEIVING: 'cell_plan_order_receiving'
  } as const;
  
  export const RefundSceneEnum = {
    CELL_PLAN_ORDER: 'CELL_PLAN_ORDER',
    VIRTUAL_ORDER: 'VIRTUAL_ORDER',
    SUBSCRIPTION: 'SUBSCRIPTION',
    PHYSICAL_ORDER_ITEM: 'PHYSICAL_ORDER_ITEM',
    PHYSICAL_ORDER: 'PHYSICAL_ORDER'
  } as const;
  
  export type RefundSceneType = (typeof RefundSceneEnum)[keyof typeof RefundSceneEnum];
  
  export const CellPlanOrderTag = {
    CREATING: '0',
    CREATED: '1',
    WAITING_PAY: '2',
    PAID: '3',
    DELIVERING: '4',
    COMPLETED: '5',
    CANCELLED: '6',
    REFUNDED: '7',
    FAIL: '8',
    INVALID: '9'
  } as const;
  
  export const CellPlanType = {
    BIRD: 'bird',
    EAGLE: 'eagle',
    ALBATROSS: 'albatross'
  } as const;
  
  export const SseEventBusScene = {
    PRIVATE: 'PRIVATE'
  } as const;
  
  export const GroupChatPolicyRel = {
    READ: 'read',
    READ_WRITE: 'read_write'
  } as const;
  
  export const FromWhere = {
    USER_NEED_STORY: 'user_need_story',
    PLAN_SEARCH: 'plan_search',
    CELL_SEARCH: 'cell_search',
    OASIS_SEARCH: 'oasis_search',
    TALENT_SEARCH: 'talent_search',
    BUSINESS_PAPER_SEARCH: 'business_paper_search',
    VIRTUAL_PRODUCT_SEARCH: 'virtual_product_search'
  } as const;
  
  export const DataLayerCellEvent = {
    IMPRESSIONS: 'impressions',
    CLICKS: 'clicks',
    APPOINTMENTS: 'appointments',
    PURCHASES: 'purchases'
  } as const;
  
  export const CodeMappingTypeEnum = {
    OCCUPATION: 'occupation',
    INDUSTRY: 'industry',
    REPORTISSUE: 'fraud_type'
  } as const;
  
  export const EnvWebsite = {
    PROD: 'https://bluvarri.com',
    PROD_WWW: 'https://www.bluvarri.com',
    PROD_WX_APPID: 'wx6b5d8cfe8cfbece5',
    PROD_WX_QRCONNECT_URI: 'https://open.weixin.qq.com/connect/qrconnect',
    LOCAL: 'http://localhost'
  } as const;
  
  export const BrandAccessWay = {
    RAW: '1',
    BRAND: '2',
    HANDLE: '3'
  } as const;
  
  export const MillstoneAc = {
    OPEN: '1',
    CLOSED: '0'
  } as const;
  
  export const DspCaseStatus = {
    PENDING: 'PENDING',
    PROCESSING: 'PROCESSING',
    COMPLAINT: 'COMPLAINT',
    RESOLVED: 'RESOLVED'
  } as const;
  
  export const VirtualOrderTag = {
    CREATING: '0',
    CREATED: '1',
    WAITING_PAY: '2',
    PAID: '3',
    DELIVERING: '4',
    COMPLETED: '5',
    CANCELLED: '6',
    REFUNDED: '7',
    REMITTANCE: '8',
    APPLY_REFUND: '9',
    FAIL: '10',
    INVALID: '11'
  } as const;
  
  export const ProposalProjectStatusEnum = {
    DRAFT: '0',
    SIGNED: '1',
    DELIVERING: '2',
    COMPLETED: '3',
    SUSPENDED: '4'
  } as const;
  
  export const SubscriptionStatusEnum = {
    ACTIVE: 'active',
    TRIALING: 'trialing',
    INCOMPLETE: 'incomplete',
    INCOMPLETE_EXPIRED: 'incomplete_expired',
    UNPAID: 'unpaid',
    CANCELED: 'canceled',
    CLOSED: 'closed'
  } as const;
  
  export const SubsBillCalendarEnum = {
    MONTHLY: 'monthly',
    QUARTERLY: 'quarterly',
    YEARLY: 'yearly'
  } as const;
  
  export const SubsOfferStatusEnum = {
    DRAFT: '1',
    ONLINE: '2',
    OFFLINE: '3'
  } as const;
  
  export const SubsOfferTypeEnum = {
    PAY_QUARTERLY_DISCOUNT_COUPON_SP: 'pay_quarterly_discount_coupon_sp',
    PAY_YEARLY_DISCOUNT_COUPON_SP: 'pay_yearly_discount_coupon_sp',
    FIRST_PERIOD_DISCOUNT_PROMO_CODE_SP: 'first_period_discount_promo_code_sp',
    FIRST_PERIOD_CASH_PROMO_CODE_SP: 'first_period_cash_promo_code_sp',
    FULL_ITEM_DISCOUNT_PROMO_CODE: 'full_item_discount_promo_code'
  } as const;
  
  export const RedeemOrderStatusEnum = {
    CREATED: '0',
    PAID: '1',
    DELIVERING: '2',
    COMPLETED: '3',
    CANCELLED: '4',
    REFUNDED: '5',
    FAIL: '6',
    INVALID: '7'
  } as const;
  
  export const AppRedeemShippingTypeEnum = {
    LOGISTICS: 'logistics',
    EMAIL: 'email',
    OTHERS: 'others'
  } as const;
  
  export const OrderStatusEnum = {
    CREATING: '0',
    CREATED: '1',
    PAID: '2',
    SHIPPED: '3',
    COMPLETED: '4',
    CANCELLED: '5',
    FAIL: '6',
    INVALID: '7',
    REFUNDED: '8'
  } as const;
  
  export const MentorshipStatusEnum = {
    APPLICATION: '1',
    TRAINING: '2',
    GRADUATED: '3'
  } as const;
  
  export const AppViberPostEmbedFacetEnum = {
    ATTACHMENT: 'attachment',
    IMAGE: 'image',
    THIRD_PARTY_IMAGE: 'third_party_image',
    THIRD_PARTY_VIDEO: 'third_party_video',
    THIRD_PARTY_AUDIO: 'third_party_audio',
    LINK: 'link',
    APPLICATION: 'application',
    COMIC: 'comic',
    LOCAL_AUDIO: 'local_audio',
    LOCAL_VIDEO: 'local_video'
  } as const;
  
  export const AppViberFileSceneEnum = {
    ATTACHMENT: 'attachment',
    IMAGE: 'image',
    COMIC: 'comic',
    LOCAL_AUDIO: 'local_audio',
    LOCAL_VIDEO: 'local_video'
  } as const;
  
  export const OasisEquityOrderStatusEnum = {
    HOLDING: '1',
    REDEEMED: '2',
    WRITE_OFF: '3',
    BUY_PENDING: '4',
    REDEEM_PENDING: '5',
    WRITE_OFF_PENDING: '6'
  } as const;
  
  export const SupplierLevelEnum = {
    STRATEGIC: 'STRATEGIC',
    LEVERAGE: 'LEVERAGE',
    BOTTLENECK: 'BOTTLENECK',
    ROUTINE: 'ROUTINE'
  } as const;
  
  export const SupplierStatusEnum = {
    ACTIVE: 'ACTIVE',
    BLACKLISTED: 'BLACKLISTED',
    TERMINATED: 'TERMINATED',
    FROZEN: 'FROZEN'
  } as const;
  
  export const AppMeetrEventStatusEnum = {
    PREPARING: 'Preparing',
    CANCELLED: 'Cancelled'
  } as const;
  
  export const AppMeetrEventTypeEnum = {
    ONLINE: 'Online',
    OFFLINE: 'Offline',
    HYBRID: 'Hybrid'
  } as const;
  
  export const AppMeetrDurationTypeEnum = {
    MINUTES: 'Minutes',
    HOURS: 'Hours',
    DAYS: 'Days',
    WEEKS: 'Weeks',
    MONTHS: 'Months'
  } as const;
  
  export const AppMeetrEventCategoryEnum = {
    TECHNOLOGY: '1',
    SOCIAL_ACTIVITY: '2',
    HOBBIES_PASSIONS: '3',
    SPORTS_FITNESS: '4',
    TRAVEL_OUTDOOR: '5',
    CAREER_BUSINESS: '6',
    GAMES: '7',
    DANCING: '8',
    MUSIC: '9',
    HEALTH_WELLBEING: '10',
    ART_CULTURE: '11',
    SCIENCE_EDUCATION: '12',
    PETS_ANIMALS: '13',
    WRITING: '14',
    PARENTS_FAMILY: '15'
  } as const;
  
  export const CoopApplicationStatusEnum = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected'
  } as const;
  
  export const CoopProgramStatusEnum = {
    RECRUITING: 'recruiting',
    CLOSED: 'closed',
    INVALID: 'invalid',
    FREEZE: 'freeze'
  } as const;
  
  export const CoopProgramWrokModeEnum = {
    FULL_TIME: 'full_time',
    PART_TIME: 'part_time',
    FLEXIBLE: 'flexible'
  } as const;
  
  export const PhysicalOrderItemStatusEnum = {
    PENDING_PAYMENT: 'pending_payment',
    PAID: 'paid',
    REFUNDED: 'refunded',
    CANCELLED: 'cancelled',
    CLOSED: 'closed',
    SETTLED: 'settled'
  } as const;
  
  export const PhysicalOrderPaymentStatusEnum = {
    UNPAID: 'UNPAID',
    PAID: 'PAID',
    PARTIAL_REFUNDED: 'PARTIAL_REFUNDED',
    FULLY_REFUNDED: 'FULLY_REFUNDED',
    REMITTING: 'REMITTING',
    ALREADY_REMITTANCE: 'ALREADY_REMITTANCE',
    CANCELLED: 'CANCELLED',
    CLOSED: 'CLOSED'
  } as const;
  
  export const PhysicalOrderShippingStatusEnum = {
    PENDING: 'pending',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered'
  } as const;
  
  export const PhysicalOrderStatusEnum = {
    PENDING_PAYMENT: 'pending_payment',
    PAID: 'paid',
    SHIPPED: 'shipped',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    CLOSED: 'closed',
    REFUNDED: 'refunded'
  } as const;
  