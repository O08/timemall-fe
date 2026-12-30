export interface EquityPeriodInfo {
  periodId: string;
  period: string;
  price: string;
  shares: string;
  sold: string;
  earningYield: string;
  holdingEquityValue: string | null;
  holdingShares: string | null;
  totalSponsor: string;
}

export interface EquitySponsorOrder {
  orderId: string;
  period: string;
  createAt: string;
  redemptionAmount: string;
  donationAmount: string;
  shares: string;
  earningYield: string;
}

export interface BuyEquityPayload {
  periodId: string;
  shares: number;
  agreement: boolean;
}
