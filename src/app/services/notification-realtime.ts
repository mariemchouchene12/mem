import { Injectable } from '@angular/core';
import { interval, Subject, Subscription } from 'rxjs';
import { NotificationApi } from './notification-api';

export interface NotificationDTO {
  id: number;
  type: 'MESSAGE' | 'MENTION' | 'TACHE';
  contenu: string;
  expediteur: string;
  projetId: number;
  lu: boolean;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationRealtime {
 notifications$ = new Subject<NotificationDTO>();

  private pollSub: Subscription | null = null;
  private lastCount = 0;

  constructor(private notifApi: NotificationApi) {}

  connect(userId: number): void {

    // éviter plusieurs connexions
    if (this.pollSub) return;

    // chargement immédiat
    this.notifApi.getAll(userId).subscribe({
      next: (notifs: NotificationDTO[]) => {

        const unread = notifs.filter(
          (n: NotificationDTO) =>
            (n.type === 'TACHE' || n.type === 'MENTION') &&
            !n.lu
        );

        this.lastCount = unread.length;

        unread.forEach((n: NotificationDTO) => {
          this.notifications$.next(n);
        });
      },
      error: (err) => {
        console.error('Erreur notifications realtime:', err);
      }
    });

    // polling chaque 10 secondes
    this.pollSub = interval(10000).subscribe(() => {

      this.notifApi.getAll(userId).subscribe({
        next: (notifs: NotificationDTO[]) => {

          const unread = notifs.filter(
            (n: NotificationDTO) =>
              (n.type === 'TACHE' || n.type === 'MENTION') &&
              !n.lu
          );

          // nouvelles notifications
          if (unread.length > this.lastCount) {

            const nouvelles = unread.slice(
              0,
              unread.length - this.lastCount
            );

            nouvelles.forEach((n: NotificationDTO) => {
              this.notifications$.next(n);
            });
          }

          this.lastCount = unread.length;
        },
        error: (err) => {
          console.error('Erreur polling notifications:', err);
        }
      });

    });
  }

  disconnect(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
    this.lastCount = 0;
  }

  // ✅ correction erreur TS2339
  resetCount(): void {
    this.lastCount = 0;
  }
}