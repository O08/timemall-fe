export interface OasisAnnounce {
  id: string;
  handle: string;
  title: string;
  subTitle?: string;
  avatar?: string;
  announceUrl?: string;
  initiator: string;
  risk?: string;
  canAddMember: string; // '0' | '1'
  forPrivate: string;   // '0' | '1'
  privateCode?: string;
  mark: string;         // '1':草稿 | '2':运营中 | '3':无管理员 | '4':违规封禁
  membership?: string | number;
}

export interface OasisChannelItem {
  oasisChannelId: string;
  channelName: string;
  channelDesc?: string;
  appLogo: string;
  appAdminUrl?: string;
  appViewUrl?: string;
}

export interface FastLinkItem {
  id: string;
  title: string;
  linkUrl: string;
  logo?: string;
  linkDetail?: string;
  createAt?: string;
}
