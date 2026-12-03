export interface MailSettings {
  revision?: string;
  host: string;
  port: number;
  user: string;
  interval: number;
  dailyTime: string;
  timezone: string;
  new: boolean;
  daily: boolean;
  notifications: boolean;
  watchIds: Record<string, string>;
}
export interface MailReport {
  id: string;
  sessionId: string;
  text: string;
  timestamp: number;
  unread: boolean;
  action: boolean;
}
export interface MailState {
  settings: MailSettings | null;
  reports: MailReport[];
  supported: boolean;
  watchStatus?: "paused" | "waiting" | "watching";
  lastFailure?: string | null;
}
export type MailRequest =
  | { action: "status" }
  | {
      action: "connect";
      host: string;
      port: number;
      user: string;
      password: string;
      consent: boolean;
      timezone: string;
    }
  | {
      action: "update";
      interval: number;
      dailyTime: string;
      new: boolean;
      daily: boolean;
      notifications: boolean;
    }
  | { action: "disconnect" }
  | { action: "read"; id: string };
