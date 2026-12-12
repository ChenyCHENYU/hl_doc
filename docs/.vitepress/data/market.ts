import type { PublicContact } from "./public-contact";
import type { Tier } from "./heroes";

export interface PlayerGroup {
  id: string;
  name: string;
  tier: Tier;
  mascot: number;
  servers: string[];
  topics: string[];
  intro: string;
  activity: string;
  rules: string[];
  number?: string;
  inviteUrl?: string;
}

export interface Merchant {
  id: string;
  nickname: string;
  servers: string[];
  specialties: string[];
  profile: string;
  tier?: Tier;
  mascot?: number;
  groupId?: string;
  records?: { title: string; detail: string; link?: string }[];
  availability?: string;
  contact?: PublicContact;
  /** 只有可公开核对的记录才用于名誉商人展示。 */
  reputation?: { level: string; basis: string; reviewedOn: string };
}

export interface MarketListing {
  id: string;
  merchantId: string;
  server: string;
  name: string;
  kind: "宠物" | "装备" | "材料";
  petId?: number;
  details: string;
  ask: string;
  status: "在售" | "已预留" | "已售";
  updatedOn: string;
}

/** 仅提交站方已复核并获本人同意的公开档案和寄售。 */
export const merchants: Merchant[] = [];
export const listings: MarketListing[] = [];
export const groups: PlayerGroup[] = [];
