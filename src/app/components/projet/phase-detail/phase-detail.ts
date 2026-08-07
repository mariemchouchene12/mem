import { Component, Input, } from '@angular/core';
import { BehaviorSubject, catchError, combineLatest, map, Observable, of, shareReplay, Subscription, switchMap, take } from 'rxjs';
import { ProjetService } from '../../../services/projet-service';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { Phase } from '../../../models/phase.model';
import { Document } from '../../documents/document/document';
import { TacheComponent } from '../../tache-component/tache-component';
import { AuthService } from '../../../services/auth.service';
import { FormsModule } from '@angular/forms';
import { ChangeRequestService } from '../../../services/change-request-service';
import { NotificationService } from '../../../services/notification-service';
import Swal from 'sweetalert2';
import { AiChat } from '../../ai-chat/ai-chat';
import { CadenceResult, CadenceService } from '../../../services/cadence-service';
export type CadenceTable = 'DEVIS' | 'COMMANDE' | 'SAISIE_VENTE_FACTURE' | 'BON_DE_LIVRAISON';

@Component({
  selector: 'app-phase-detail',
  imports: [CommonModule,RouterModule , Sidebar , Document, TacheComponent, FormsModule],
  templateUrl: './phase-detail.html',
  styleUrl: './phase-detail.css',
})
export class PhaseDetail {
 
 
  cr = { title: '', description: '' };
 
  @Input() isBlocked: boolean = false;
 
  private refreshTrigger$ = new BehaviorSubject<void>(undefined);
  private paramMapSub?: Subscription;
 
  activeTab: 'documents' | 'taches' | 'cadence' | 'actions' = 'documents';
 
  // ─── Cadence sub-tabs ────────────────────────────────────────────────────────
  cadenceSubTab: 'devis' | 'commande' | 'facture' | 'bon_livraison' = 'devis';
 
  // ─── Refs ────────────────────────────────────────────────────────────────────
  devisRef         = '';
  commandeRef      = '';
  factureRef       = '';
  bonLivraisonRef  = '';
 
  // ─── Data ────────────────────────────────────────────────────────────────────
  devisData:        CadenceResult | null = null;
  commandeData:     CadenceResult | null = null;
  factureData:      CadenceResult | null = null;
  bonLivraisonData: CadenceResult | null = null;
 
  // ─── Phase streams ───────────────────────────────────────────────────────────
  phases$: Observable<Phase[]>;
  selectedPhase$: Observable<Phase | null>;
  errorMsg = '';
 
  currentUserRole: string | null = null;
  canTerminatePhase = false;
  isProjectBlocked = false;
 
  private currentIdProjet: number | null = null;
  private currentIdPhase:  number | null = null;
 
  trackByPhaseId = (_: number, ph: Phase) => ph.idPhase;
 
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projetService: ProjetService,
    private authService: AuthService,
    private changeRequestService: ChangeRequestService,
    private crNotif: NotificationService,
    private cadenceService: CadenceService
  ) {
    this.currentUserRole  = this.authService.getUserRole();
    this.canTerminatePhase =
      this.currentUserRole === 'ADMIN' || this.currentUserRole === 'PLANIFICATEUR';
 
    const idProjet$ = this.route.paramMap.pipe(
      map(params => Number(params.get('id'))),
      map(id => (isNaN(id) ? 0 : id))
    );
 
    const phaseId$ = this.route.paramMap.pipe(
      map(params => Number(params.get('phaseId'))),
      map(id => (isNaN(id) ? 0 : id))
    );
 
    this.phases$ = combineLatest([idProjet$, this.refreshTrigger$]).pipe(
      switchMap(([idProjet]) => {
        if (!idProjet) return of([] as Phase[]);
 
        this.changeRequestService.hasPendingForProjet(idProjet).subscribe({
          next: blocked => (this.isProjectBlocked = blocked),
          error: err    => console.error('Erreur vérification CR projet:', err),
        });
 
        return this.projetService.getPhasesByProjet(idProjet).pipe(
          catchError(err => {
            console.error(err);
            this.errorMsg = 'Erreur lors du chargement des phases';
            return of([] as Phase[]);
          })
        );
      }),
      map(phases => [...phases].sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0))),
      shareReplay(1)
    );
 
    this.selectedPhase$ = combineLatest([this.phases$, phaseId$]).pipe(
      map(([phases, phaseId]) => phases.find(p => p.idPhase === phaseId) ?? null),
      shareReplay(1)
    );
 
    this.paramMapSub = this.route.paramMap.subscribe(() => {
      this.loadAllFromStorage();
    });
  }
 
  ngOnInit(): void {
    this.loadAllFromStorage();
  }
 
  ngOnDestroy(): void {
    this.paramMapSub?.unsubscribe();
  }
 
  // ─── LocalStorage helpers ─────────────────────────────────────────────────────
  private storageKey(table: CadenceTable, idProjet: number, idPhase: number): string {
    return `cadenceRef_${table}_${idProjet}_${idPhase}`;
  }
 
  private loadAllFromStorage(): void {
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    const idPhase  = Number(this.route.snapshot.paramMap.get('phaseId'));
    if (!idProjet || !idPhase) return;
 
    // Éviter re-trigger inutile
    if (this.currentIdProjet === idProjet && this.currentIdPhase === idPhase) return;
    this.currentIdProjet = idProjet;
    this.currentIdPhase  = idPhase;
 
    this.loadFromStorage('DEVIS',                idProjet, idPhase);
    this.loadFromStorage('COMMANDE',             idProjet, idPhase);
    this.loadFromStorage('SAISIE_VENTE_FACTURE', idProjet, idPhase);
    this.loadFromStorage('BON_DE_LIVRAISON',     idProjet, idPhase);
  }
 
  private loadFromStorage(table: CadenceTable, idProjet: number, idPhase: number): void {
    const saved = localStorage.getItem(this.storageKey(table, idProjet, idPhase));
    if (saved) {
      this.setRef(table, saved);
      this.loadTable(table);
    } else {
      this.setRef(table, '');
      this.setData(table, null);
    }
  }
 
  // ─── Ref & Data setters génériques ───────────────────────────────────────────
  private setRef(table: CadenceTable, value: string): void {
    switch (table) {
      case 'DEVIS':                this.devisRef        = value; break;
      case 'COMMANDE':             this.commandeRef     = value; break;
      case 'SAISIE_VENTE_FACTURE': this.factureRef      = value; break;
      case 'BON_DE_LIVRAISON':     this.bonLivraisonRef = value; break;
    }
  }
 
  private setData(table: CadenceTable, data: CadenceResult | null): void {
    switch (table) {
      case 'DEVIS':                this.devisData        = data; break;
      case 'COMMANDE':             this.commandeData     = data; break;
      case 'SAISIE_VENTE_FACTURE': this.factureData      = data; break;
      case 'BON_DE_LIVRAISON':     this.bonLivraisonData = data; break;
    }
  }
 
  getRef(table: CadenceTable): string {
    switch (table) {
      case 'DEVIS':                return this.devisRef;
      case 'COMMANDE':             return this.commandeRef;
      case 'SAISIE_VENTE_FACTURE': return this.factureRef;
      case 'BON_DE_LIVRAISON':     return this.bonLivraisonRef;
      default:                     return '';
    }
  }
 
  getData(table: CadenceTable): CadenceResult | null {
    switch (table) {
      case 'DEVIS':                return this.devisData;
      case 'COMMANDE':             return this.commandeData;
      case 'SAISIE_VENTE_FACTURE': return this.factureData;
      case 'BON_DE_LIVRAISON':     return this.bonLivraisonData;
      default:                     return null;
    }
  }
 
  // ─── Chargement d'une table Cadence ──────────────────────────────────────────
  loadTable(table: CadenceTable): void {
    const ref = this.getRef(table).trim();
    if (!ref) return;
 
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    const idPhase  = Number(this.route.snapshot.paramMap.get('phaseId'));
    if (!idProjet || !idPhase) return;
 
    localStorage.setItem(this.storageKey(table, idProjet, idPhase), ref);
    this.setData(table, null); // reset pour afficher le loader
 
    this.cadenceService.getByProjet(ref, table, 50).subscribe({
      next:  res => this.setData(table, res),
      error: err => {
        console.error(`Cadence [${table}]:`, err);
        this.setData(table, null);
      }
    });
  }
 
  // Met à jour la ref depuis l'input HTML et charge si Enter
  onRefChange(table: CadenceTable, value: string): void {
    this.setRef(table, value);
  }
 
  // ─── Helper colonnes ─────────────────────────────────────────────────────────
  columnsOf(data: CadenceResult | null): string[] {
    if (!data?.data?.length) return [];
    return Object.keys(data.data[0]);
  }
 
  // ─── Navigation ──────────────────────────────────────────────────────────────
  goToPhase(ph: Phase): void {
    if (this.isProjectBlocked) {
      this.errorMsg = 'Une Change Request est en attente de validation. Toutes les phases sont bloquées.';
      return;
    }
 
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
 
    this.phases$.pipe(take(1)).subscribe(phases => {
      const previousGroup = ph.ordre - 1;
      if (previousGroup > 0) {
        const previousPhases = phases.filter(p => p.ordre === previousGroup);
        const allFinished    = previousPhases.every(p => p.statut === 'terminee');
        if (!allFinished) {
          this.errorMsg = `Toutes les phases de l'ordre ${previousGroup} doivent être terminées avant de continuer`;
          return;
        }
      }
      this.errorMsg = '';
      this.router.navigate(['/projet', idProjet, 'phase', ph.idPhase]);
    });
  }
 
  isActive(ph: Phase): boolean {
    const phaseId = Number(this.route.snapshot.paramMap.get('phaseId'));
    return ph.idPhase === phaseId;
  }
 
  backToProjet(): void {
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    this.router.navigate(['/projet', idProjet]);
  }
 
  phaseLabel(s: Phase['statut']): string {
    if (s === 'terminee')       return 'Terminée';
    if (s === 'en_cours')       return 'En cours';
    return 'Non commencée';
  }
 
  phaseBadgeClass(s: Phase['statut']) {
    return {
      done:     s === 'terminee',
      progress: s === 'en_cours',
      todo:     s === 'non_commencee',
    };
  }
 
  onDocumentAdded(): void {
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    const idPhase  = Number(this.route.snapshot.paramMap.get('phaseId'));
    if (!idProjet || !idPhase) return;
 
    this.projetService.refreshPhaseStatut(idProjet, idPhase).subscribe({
      next:  () => { this.errorMsg = ''; this.reloadPhases(); },
      error: err => { console.error(err); this.errorMsg = 'Erreur lors du rafraîchissement automatique du statut'; }
    });
  }
 
  terminerPhase(): void {
    if (this.isProjectBlocked) {
      this.errorMsg = 'Une Change Request est en attente de validation. Impossible de terminer la phase.';
      return;
    }
    if (!this.canTerminatePhase) {
      this.errorMsg = "Vous n'avez pas le droit de terminer cette phase";
      return;
    }
 
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    const idPhase  = Number(this.route.snapshot.paramMap.get('phaseId'));
    if (!idProjet || !idPhase) return;
 
    this.projetService.updatePhaseStatut(idProjet, idPhase, 'terminee').subscribe({
      next:  () => { this.errorMsg = ''; this.reloadPhases(); },
      error: err => { console.error(err); this.errorMsg = 'Erreur lors de la mise à jour du statut'; }
    });
  }
 
  submitCR(): void {
    const projetPhaseId = Number(this.route.snapshot.paramMap.get('phaseId'));
    const userId        = this.authService.getUserId();
 
    if (!userId) {
      Swal.fire({ icon: 'error', title: 'Erreur', text: 'Utilisateur non connecté' });
      return;
    }
 
    Swal.fire({
      title: "Confirmer l'envoi ?",
      text: 'Voulez-vous envoyer cette Change Request ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui, envoyer',
      cancelButtonText: 'Non, annuler'
    }).then(result => {
      if (result.isConfirmed) {
        this.changeRequestService.create(this.cr, projetPhaseId, userId).subscribe({
          next: () => {
            this.isProjectBlocked = true;
            this.crNotif.notify();
            Swal.fire({ icon: 'success', title: 'Envoyé !', text: 'Change Request envoyée avec succès.', confirmButtonText: 'OK' });
            this.cr = { title: '', description: '' };
            this.reloadPhases();
          },
          error: err => {
            console.error(err);
            Swal.fire({ icon: 'error', title: 'Erreur', text: "Erreur lors de l'envoi de la Change Request" });
          }
        });
      }
    });
  }
 
  private reloadPhases(): void {
    this.refreshTrigger$.next();
  }
}