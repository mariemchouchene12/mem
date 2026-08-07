import { Injectable } from '@angular/core';
import { ReplaySubject, Subject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class TacheRefreshService {

 private tacheCreee$ = new ReplaySubject<number>(1);
  tacheCreee = this.tacheCreee$.asObservable();

  notifierTacheCreee(phaseId: number) {
    this.tacheCreee$.next(phaseId);
  }

  // Vider le buffer après consommation
  reset() {
    this.tacheCreee$ = new ReplaySubject<number>(1);
    this.tacheCreee = this.tacheCreee$.asObservable();
  }
  
}
