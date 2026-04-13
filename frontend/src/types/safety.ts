export type SafetyCategory = 'alert' | 'news' | 'energy';

export interface MonitoredChannel {
  id: number;
  username: string;
  title: string;
  region: string;
  category: SafetyCategory;
  country: string;
  isActive: boolean;
  lastMessage?: {
    text: string;
    date: string;
    telegramMessageId: number;
  } | null;
}

export interface ChannelMessage {
  id: number;
  text: string;
  date: string;
  telegramMessageId: number;
  channel: {
    id: number;
    username: string;
    title: string;
    region: string;
    category: SafetyCategory;
    country: string;
  };
}
