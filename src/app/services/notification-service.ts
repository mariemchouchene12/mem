import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private _refresh$ = new Subject<void>();
  refresh$ = this._refresh$.asObservable();

  notify(): void {
    this._refresh$.next();
  }
}
