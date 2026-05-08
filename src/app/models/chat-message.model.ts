export interface ChatMessage {
  senderId: number;
  receiverId: number;
  content: string | null;
  type: 'TEXT' | 'AUDIO';
  audioPath: string | null;
  senderNom: string;
  senderPrenom: string;
  sentAt: string;
}