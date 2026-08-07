export interface AppNotification {
  id: number;
  message: string;
  lu: boolean;
  createdAt: string;
  user?: { id: number };
}