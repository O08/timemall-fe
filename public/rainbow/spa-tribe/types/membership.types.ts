export type MembershipCardType = 'monthly' | 'yearly';

export interface MembershipChannelFeature {
  channelId: string;
  channelName: string;
}

export interface MembershipTierItem {
  tierId: string;
  tierName: string;
  tierDescription: string;
  price: string;
  thumbnail?: string | null;
  endAt?: string | null;
  features: MembershipChannelFeature[];
}

export interface SubscribeTierPayload {
  tierId: string;
  cardType: MembershipCardType;
}
