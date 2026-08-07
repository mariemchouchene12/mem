import { ChangeDetectorRef, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { ChatMessage } from '../../models/chat-message.model';
import { AiChatService } from '../../services/ai-chat-service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProjetService } from '../../services/projet-service';
import { Sidebar } from '../sidebar/sidebar';
import { AuthService, User } from '../../services/auth.service';
import { TacheRefreshService } from '../../services/tache-refresh-service';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';


interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}
@Component({
  selector: 'app-ai-chat',
  imports: [CommonModule, FormsModule, Sidebar],
  templateUrl: './ai-chat.html',
  styleUrl: './ai-chat.css',
})
export class AiChat {
   // ===== RECHERCHE =====
  isSearching = false;
  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;
 
  private _searchQuery = '';
  get searchQuery(): string {
    return this._searchQuery;
  }
  set searchQuery(value: string) {
    this._searchQuery = value;
    this.searchSubject.next(value);
  }
 
  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;
 
  // ===== DOCS CHAT DE LA PHASE =====
  chatDocsPhase: any[] = [];
  loadingChatDocs = false;
  // ===== PROJETS =====
  projets: any[] = [];
  projetSelectionne: any = null;
 
  // ===== MESSAGES =====
  messages: any[] = [];
  inputMessage = '';
  isLoading = false;
  isSending = false;
 
  // ===== USERS / MENTIONS =====
  usersProjet: any[] = [];
  mentionSuggestions: any[] = [];
  showSuggestions = false;
  currentUser: User | null = null;
 
  // ===== PHASES =====
  phases: any[] = [];
 
  // ===== FORMULAIRE TÂCHE =====
  showTacheForm = false;
  tacheForm = {
    titre: '',
    description: '',
    userId: null as number | null,
    phaseId: null as number | null
  };
 
  // ===== UPLOAD FICHIER =====
  showFileUploadModal = false;
  pendingFile: File | null = null;
  selectedModeleId: number | null = null;
  selectedPhaseIdForFile: number | null = null;
  fileCommentaire = '';
  documentModeles: any[] = [];
  loadingModeles = false;
  isUploadingFile = false;
 
  // ===== GETTERS =====
  get senderId(): number | null {
    return this.authService.getUserId();
  }
 
  get canCreateTache(): boolean {
    return this.currentUser?.role === 'PLANIFICATEUR'
        || this.currentUser?.role === 'ADMIN';
  }
  get phasesEnCours(): any[] {
    return this.phases.filter(ph =>
      ph.statut?.toLowerCase() === 'en_cours'
    );
  }
  canUploadWithModel(): boolean {
    return this.currentUser?.role === 'ADMIN'
        || this.currentUser?.role === 'PLANIFICATEUR'
        || this.currentUser?.role === 'BUREAU_ETUDE';
  }
 
  constructor(
    private chatService: AiChatService,
    private projetService: ProjetService,
    private authService: AuthService,
    private tacheEventService: TacheRefreshService,
    private cdr: ChangeDetectorRef
  ) {}
 
  ngOnInit() {
    this.loadCurrentUser();
    this.loadProjets();
 
    // 🔍 Recherche live avec debounce
    this.searchSub = this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe((query) => {
      this.runSearch(query);
    });
  }
 
  ngOnDestroy() {
    this.searchSub?.unsubscribe();
  }
 
  // ===== INIT =====
 
  loadCurrentUser() {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        this.cdr.detectChanges();
      }
    });
  }
 
  loadProjets() {
    this.projetService.getAllProjets().subscribe({
      next: (res) => {
        this.projets = res;
        const saved = sessionStorage.getItem('chatProjetSelectionne');
        if (saved) {
          const found = this.projets.find(
            p => p.idProjet === JSON.parse(saved).idProjet
          );
          if (found) {
            this.projetSelectionne = found;
            this.loadHistory();
            this.loadUsersProjet();
            this.loadPhases(); // ✅ charger phases dès restauration
          }
        }
        this.cdr.detectChanges();
      }
    });
  }
 
  onSelectProjet(projet: any) {
    this.projetSelectionne = projet;
    this.messages = [];
    this.showTacheForm = false;
    this.phases = [];
    this._searchQuery = '';
    sessionStorage.setItem('chatProjetSelectionne', JSON.stringify(projet));
    this.loadHistory();
    this.loadUsersProjet();
    this.loadPhases(); // ✅ charger phases dès sélection projet
  }
 
  loadHistory() {
    if (!this.projetSelectionne) return;
    this.chatService.getHistory(this.projetSelectionne.idProjet).subscribe({
      next: (res) => {
        this.messages = res.map((m: any) => ({
          content: m.content,
          sender: m.sender || null,
          type: m.type || 'TEXT',
          fileName: m.fileName,
          filePath: m.filePath,
          linkedToDocument: false
        }));
        this.cdr.detectChanges();
        this.scrollToBottom();
      }
    });
  }
 
  loadUsersProjet() {
    if (!this.projetSelectionne) return;
    this.chatService.getUsersProjet(this.projetSelectionne.idProjet).subscribe({
      next: (res) => {
        this.usersProjet = res.filter((u: any) => u.id !== this.senderId);
        this.cdr.detectChanges();
      }
    });
  }
 
  loadPhases() {
    if (!this.projetSelectionne) return;
    this.chatService.getPhasesByProjet(this.projetSelectionne.idProjet).subscribe({
      next: (res) => {
        this.phases = res;
        this.cdr.detectChanges();
      },
      error: () => {
        this.phases = [];
      }
    });
  }
 
  // ===== FORMULAIRE TÂCHE =====
 
  openTacheForm() {
    if (!this.projetSelectionne) return;
    this.showTacheForm = true;
    // phases déjà chargées, pas besoin de recharger
    this.cdr.detectChanges();
  }
 
  closeTacheForm() {
    this.showTacheForm = false;
    this.tacheForm = { titre: '', description: '', userId: null, phaseId: null };
    this.cdr.detectChanges();
  }
 
  submitTache() {
    if (!this.tacheForm.titre.trim()) { alert('Titre obligatoire'); return; }
    if (!this.tacheForm.userId) { alert('Choisir un utilisateur'); return; }
    if (!this.tacheForm.phaseId) { alert('Choisir une phase'); return; }
 
    const payload = {
      titre: this.tacheForm.titre,
      description: this.tacheForm.description,
      userId: this.tacheForm.userId!,
      phaseId: this.tacheForm.phaseId!,
      projetId: this.projetSelectionne.idProjet,
      senderId: this.senderId!
    };
 
    this.chatService.createTache(payload).subscribe({
      next: (tache) => {
        const phase = this.phases.find(p => p.idProjetPhase === this.tacheForm.phaseId);
        this.messages.push({
          content: `✅ Tâche créée !\n📋 ${tache.titre}\n` +
                   `📝 ${tache.description || 'Aucune description'}\n` +
                   `👤 Assignée à : ${tache.user?.prenom} ${tache.user?.nom}\n` +
                   `📌 Phase : ${phase?.phaseModele?.nomPhase || ''}`,
          sender: null,
          type: 'TEXT'
        });
        this.tacheEventService.notifierTacheCreee(this.tacheForm.phaseId!);
        this.closeTacheForm();
        this.cdr.detectChanges();
        this.scrollToBottom();
      },
      error: (err) => alert('Erreur : ' + (err.error || err.message))
    });
  }
 
  // ===== UPLOAD FICHIER =====
 
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
 
    this.pendingFile = input.files[0];
    this.showFileUploadModal = true;
    this.selectedModeleId = null;
    this.selectedPhaseIdForFile = null;
    this.fileCommentaire = '';
    this.documentModeles = [];
    this.chatDocsPhase = [];
 
    // ✅ Auto-détecter phase en cours et charger modèles directement
    const enCours = this.phasesEnCours;
 
    if (enCours.length === 1) {
      // Une seule phase en cours → auto-sélectionner
      this.selectedPhaseIdForFile = enCours[0].idPhase;
      this.onPhaseFileChange(this.selectedPhaseIdForFile);
    } else if (enCours.length > 1) {
      // Plusieurs phases en cours → laisser le select visible
      // (cas rare mais possible)
    }
    // Si 0 phases en cours → message d'avertissement déjà géré dans le HTML
 
    this.cdr.detectChanges();
    input.value = '';
  }
 
  onPhaseFileChange(phaseId: number | null) {
    this.documentModeles = [];
    this.selectedModeleId = null;
    this.chatDocsPhase = [];
 
    if (!phaseId) return;
 
    this.loadingModeles = true;
    this.loadingChatDocs = true;
    this.cdr.detectChanges();
 
    this.chatService.getDocumentModelesByPhase(phaseId).subscribe({
      next: (res) => {
        console.log('MODELES RAW:', res);
        // L'API retourne DocumentModeleDTO[] avec { id, nom, documents[] }
        // ou parfois { idDocumentModele, nomDocument, documents[] }
        // On normalise pour être sûr
        this.documentModeles = (res ?? []).map((m: any) => ({
          id: m.id ?? m.idDocumentModele,
          nom: m.nom ?? m.nomDocument
        }));
        console.log('MODELES NORMALISES:', this.documentModeles);
        this.loadingModeles = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('MODELES ERROR:', err);
        this.documentModeles = [];
        this.loadingModeles = false;
        this.cdr.detectChanges();
      }
    });
 
    // Charger les docs chat de cette phase
    // On réutilise le service document via chatService ou un appel HTTP direct
    // Ajout d'un endpoint dans AiChatService :
    this.chatService.getChatDocsByPhase(phaseId).subscribe({
      next: (docs) => {
        this.chatDocsPhase = docs.filter((d: any) =>
          d.reference?.startsWith('CHAT')
        );
        this.loadingChatDocs = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.chatDocsPhase = [];
        this.loadingChatDocs = false;
        this.cdr.detectChanges();
      }
    });
  }
 
  closeFileModal() {
    this.showFileUploadModal = false;
    this.pendingFile = null;
    this.selectedModeleId = null;
    this.selectedPhaseIdForFile = null;
    this.fileCommentaire = '';
    this.documentModeles = [];
    this.isUploadingFile = false;
    this.cdr.detectChanges();
  }
 
  confirmFileUpload() {
    if (!this.pendingFile) return;
 
    this.isUploadingFile = true;
    this.cdr.detectChanges();
 
    const formData = new FormData();
    formData.append('file', this.pendingFile);
    formData.append('projetId', this.projetSelectionne.idProjet.toString());
    formData.append('senderId', this.senderId!.toString());
 
    // Envoyer phaseId si sélectionné
    if (this.selectedPhaseIdForFile) {
      formData.append('phaseId', this.selectedPhaseIdForFile.toString());
    }
 
    // Envoyer documentModeleId + commentaire si modèle sélectionné
    if (this.selectedModeleId) {
      formData.append('documentModeleId', this.selectedModeleId.toString());
      formData.append('commentaire', this.fileCommentaire || '');
    }
 
    this.chatService.uploadFile(formData).subscribe({
      next: (msg) => {
        this.messages.push({
          content: msg.content,
          sender: {
            id: this.senderId,
            prenom: this.currentUser?.prenom,
            nom: this.currentUser?.nom
          },
          type: 'FILE',
          fileName: msg.fileName,
          filePath: msg.filePath,
          linkedToDocument: !!this.selectedModeleId
        });
 
        // Notifier refresh documents si lié à une phase
        if (this.selectedPhaseIdForFile) {
          this.tacheEventService.notifierTacheCreee(this.selectedPhaseIdForFile);
        }
 
        this.isUploadingFile = false;
        this.closeFileModal();
        this.cdr.detectChanges();
        this.scrollToBottom();
      },
      error: () => {
        this.isUploadingFile = false;
        this.cdr.detectChanges();
        alert('Erreur upload fichier');
      }
    });
  }
 
  // ===== SEND MESSAGE =====
 
  sendMessage() {
    if (!this.inputMessage.trim()) return;
    if (!this.projetSelectionne) return;
    if (!this.senderId) return;
    if (this.isSending || this.isLoading) return;
 
    this.isSending = true;
    this.isLoading = true;
 
    const messageText = this.inputMessage.trim();
    const payload = {
      message: messageText,
      projetId: this.projetSelectionne.idProjet,
      senderId: this.senderId
    };
 
    this.inputMessage = '';
    this.showSuggestions = false;
 
    this.messages.push({
      content: messageText,
      sender: {
        id: this.senderId,
        prenom: this.currentUser?.prenom,
        nom: this.currentUser?.nom
      },
      type: 'TEXT'
    });
    this.cdr.detectChanges();
    this.scrollToBottom();
 
    this.chatService.sendMessage(payload).subscribe({
      next: (res) => {
        if (res.reply) {
          this.messages.push({ content: res.reply, sender: null, type: 'TEXT' });
          if (res.phaseId) {
            this.tacheEventService.notifierTacheCreee(res.phaseId);
          }
        }
        this.isLoading = false;
        this.isSending = false;
        this.cdr.detectChanges();
        this.scrollToBottom();
      },
      error: () => {
        this.isLoading = false;
        this.isSending = false;
        this.cdr.detectChanges();
      }
    });
  }
 
  // ===== MENTIONS =====
 
  onInputChange() {
    const text = this.inputMessage;
    const atIndex = text.lastIndexOf('@');
    if (atIndex === -1) { this.showSuggestions = false; return; }
    const query = text.substring(atIndex + 1).toLowerCase();
    this.mentionSuggestions = query.length === 0
      ? this.usersProjet
      : this.usersProjet.filter((u: any) =>
          u.prenom?.toLowerCase().startsWith(query) ||
          u.nom?.toLowerCase().startsWith(query)
        );
    this.showSuggestions = this.mentionSuggestions.length > 0;
  }
 
  selectMention(user: any) {
    const atIndex = this.inputMessage.lastIndexOf('@');
    this.inputMessage = this.inputMessage.substring(0, atIndex) + '@' + user.prenom + ' ';
    this.showSuggestions = false;
  }
 
  closeSuggestions() {
    setTimeout(() => { this.showSuggestions = false; }, 200);
  }
 
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') { this.showSuggestions = false; return; }
    if (event.key === 'Enter' && !event.shiftKey && !this.showSuggestions) {
      event.preventDefault();
      event.stopPropagation();
      this.sendMessage();
    }
  }
 
  // ===== UTILS =====
 
  formatContent(content: string): string {
    if (!content) return '';
    return content
      .replace(/@(\w+)/g, '<span class="mention">@$1</span>')
      .replace(/\n/g, '<br>');
  }
 
  scrollToBottom() {
    setTimeout(() => {
      const box = document.querySelector('.chat-messages');
      if (box) box.scrollTop = box.scrollHeight;
    }, 100);
  }
 
  clearMessages() {
    if (!this.projetSelectionne) return;
    if (!confirm('Supprimer tout l\'historique ?')) return;
 
    this.chatService.clearHistory(this.projetSelectionne.idProjet).subscribe({
      next: () => {
        this.messages = [];
        this.cdr.detectChanges();
      },
      error: () => alert('Erreur lors de la suppression')
    });
  }
 
  downloadFile(fileName: string) {
    this.chatService.downloadFile(fileName).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => alert('Erreur téléchargement')
    });
  }
 
  getDisplayName(fileName: string): string {
    if (!fileName) return '';
    const parts = fileName.split('_');
    return parts.length > 1 ? parts.slice(1).join('_') : fileName;
  }
 
  // ===== RECHERCHE =====
 
  /**
   * Exécute la recherche réelle (appelée automatiquement via debounce,
   * ou directement via Enter / bouton "Rechercher").
   */
  private runSearch(query: string) {
    if (!this.projetSelectionne) return;
    const q = query.trim();
 
    if (!q) {
      this.loadHistory();
      return;
    }
 
    this.isSearching = true;
    this.chatService.searchSemantic(this.projetSelectionne.idProjet, q).subscribe({
      next: (res) => {
        this.messages = res.map((m: any) => ({
          content: m.content,
          sender: m.sender || null,
          type: m.type || 'TEXT',
          fileName: m.fileName,
          filePath: m.filePath,
          linkedToDocument: false
        }));
        this.isSearching = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isSearching = false;
        this.cdr.detectChanges();
      }
    });
  }
 
  /**
   * Appel manuel (clic sur "Rechercher" ou touche Enter) — exécute
   * la recherche immédiatement sans attendre le debounce.
   */
  onSearch() {
    this.runSearch(this.searchQuery);
  }
 
  clearSearch() {
    this._searchQuery = '';
    this.loadHistory();
  }
}

//   searchQuery = '';
// isSearching = false;
// @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;
 
// // ===== DOCS CHAT DE LA PHASE =====
// chatDocsPhase: any[] = [];
// loadingChatDocs = false;
//   // ===== PROJETS =====
//   projets: any[] = [];
//   projetSelectionne: any = null;
 
//   // ===== MESSAGES =====
//   messages: any[] = [];
//   inputMessage = '';
//   isLoading = false;
//   isSending = false;
 
//   // ===== USERS / MENTIONS =====
//   usersProjet: any[] = [];
//   mentionSuggestions: any[] = [];
//   showSuggestions = false;
//   currentUser: User | null = null;
 
//   // ===== PHASES =====
//   phases: any[] = [];
 
//   // ===== FORMULAIRE TÂCHE =====
//   showTacheForm = false;
//   tacheForm = {
//     titre: '',
//     description: '',
//     userId: null as number | null,
//     phaseId: null as number | null
//   };
 
//   // ===== UPLOAD FICHIER =====
//   showFileUploadModal = false;
//   pendingFile: File | null = null;
//   selectedModeleId: number | null = null;
//   selectedPhaseIdForFile: number | null = null;
//   fileCommentaire = '';
//   documentModeles: any[] = [];
//   loadingModeles = false;
//   isUploadingFile = false;
 
//   // ===== GETTERS =====
//   get senderId(): number | null {
//     return this.authService.getUserId();
//   }
 
//   get canCreateTache(): boolean {
//     return this.currentUser?.role === 'PLANIFICATEUR'
//         || this.currentUser?.role === 'ADMIN';
//   }
// get phasesEnCours(): any[] {
//   return this.phases.filter(ph => 
//     ph.statut?.toLowerCase() === 'en_cours'
//   );
// }
//   canUploadWithModel(): boolean {
//     return this.currentUser?.role === 'ADMIN'
//         || this.currentUser?.role === 'PLANIFICATEUR'
//         || this.currentUser?.role === 'BUREAU_ETUDE';
//   }
 
//   constructor(
//     private chatService: AiChatService,
//     private projetService: ProjetService,
//     private authService: AuthService,
//     private tacheEventService: TacheRefreshService,
//     private cdr: ChangeDetectorRef
//   ) {}
 
//   ngOnInit() {
//     this.loadCurrentUser();
//     this.loadProjets();
//   }
 
//   // ===== INIT =====
 
//   loadCurrentUser() {
//     this.authService.getCurrentUser().subscribe({
//       next: (user) => {
//         this.currentUser = user;
//         this.cdr.detectChanges();
//       }
//     });
//   }
 
//   loadProjets() {
//     this.projetService.getAllProjets().subscribe({
//       next: (res) => {
//         this.projets = res;
//         const saved = sessionStorage.getItem('chatProjetSelectionne');
//         if (saved) {
//           const found = this.projets.find(
//             p => p.idProjet === JSON.parse(saved).idProjet
//           );
//           if (found) {
//             this.projetSelectionne = found;
//             this.loadHistory();
//             this.loadUsersProjet();
//             this.loadPhases(); // ✅ charger phases dès restauration
//           }
//         }
//         this.cdr.detectChanges();
//       }
//     });
//   }
 
//   onSelectProjet(projet: any) {
//     this.projetSelectionne = projet;
//     this.messages = [];
//     this.showTacheForm = false;
//     this.phases = [];
//     sessionStorage.setItem('chatProjetSelectionne', JSON.stringify(projet));
//     this.loadHistory();
//     this.loadUsersProjet();
//     this.loadPhases(); // ✅ charger phases dès sélection projet
//   }
 
//   loadHistory() {
//     if (!this.projetSelectionne) return;
//     this.chatService.getHistory(this.projetSelectionne.idProjet).subscribe({
//       next: (res) => {
//         this.messages = res.map((m: any) => ({
//           content: m.content,
//           sender: m.sender || null,
//           type: m.type || 'TEXT',
//           fileName: m.fileName,
//           filePath: m.filePath,
//           linkedToDocument: false
//         }));
//         this.cdr.detectChanges();
//         this.scrollToBottom();
//       }
//     });
//   }
 
//   loadUsersProjet() {
//     if (!this.projetSelectionne) return;
//     this.chatService.getUsersProjet(this.projetSelectionne.idProjet).subscribe({
//       next: (res) => {
//         this.usersProjet = res.filter((u: any) => u.id !== this.senderId);
//         this.cdr.detectChanges();
//       }
//     });
//   }
 
//   loadPhases() {
//     if (!this.projetSelectionne) return;
//     this.chatService.getPhasesByProjet(this.projetSelectionne.idProjet).subscribe({
//       next: (res) => {
//         this.phases = res;
//         this.cdr.detectChanges();
//       },
//       error: () => {
//         this.phases = [];
//       }
//     });
//   }
 
//   // ===== FORMULAIRE TÂCHE =====
 
//   openTacheForm() {
//     if (!this.projetSelectionne) return;
//     this.showTacheForm = true;
//     // phases déjà chargées, pas besoin de recharger
//     this.cdr.detectChanges();
//   }
 
//   closeTacheForm() {
//     this.showTacheForm = false;
//     this.tacheForm = { titre: '', description: '', userId: null, phaseId: null };
//     this.cdr.detectChanges();
//   }
 
//   submitTache() {
//     if (!this.tacheForm.titre.trim()) { alert('Titre obligatoire'); return; }
//     if (!this.tacheForm.userId) { alert('Choisir un utilisateur'); return; }
//     if (!this.tacheForm.phaseId) { alert('Choisir une phase'); return; }
 
//     const payload = {
//       titre: this.tacheForm.titre,
//       description: this.tacheForm.description,
//       userId: this.tacheForm.userId!,
//       phaseId: this.tacheForm.phaseId!,
//       projetId: this.projetSelectionne.idProjet,
//       senderId: this.senderId!
//     };
 
//     this.chatService.createTache(payload).subscribe({
//       next: (tache) => {
//         const phase = this.phases.find(p => p.idProjetPhase === this.tacheForm.phaseId);
//         this.messages.push({
//           content: `✅ Tâche créée !\n📋 ${tache.titre}\n` +
//                    `📝 ${tache.description || 'Aucune description'}\n` +
//                    `👤 Assignée à : ${tache.user?.prenom} ${tache.user?.nom}\n` +
//                    `📌 Phase : ${phase?.phaseModele?.nomPhase || ''}`,
//           sender: null,
//           type: 'TEXT'
//         });
//         this.tacheEventService.notifierTacheCreee(this.tacheForm.phaseId!);
//         this.closeTacheForm();
//         this.cdr.detectChanges();
//         this.scrollToBottom();
//       },
//       error: (err) => alert('Erreur : ' + (err.error || err.message))
//     });
//   }
 
//   // ===== UPLOAD FICHIER =====
 
// onFileSelected(event: Event): void {
//   const input = event.target as HTMLInputElement;
//   if (!input.files?.length) return;

//   this.pendingFile = input.files[0];
//   this.showFileUploadModal = true;
//   this.selectedModeleId = null;
//   this.selectedPhaseIdForFile = null;
//   this.fileCommentaire = '';
//   this.documentModeles = [];
//   this.chatDocsPhase = [];

//   // ✅ Auto-détecter phase en cours et charger modèles directement
//   const enCours = this.phasesEnCours;

//   if (enCours.length === 1) {
//     // Une seule phase en cours → auto-sélectionner
//     this.selectedPhaseIdForFile = enCours[0].idPhase;
//     this.onPhaseFileChange(this.selectedPhaseIdForFile);
//   } else if (enCours.length > 1) {
//     // Plusieurs phases en cours → laisser le select visible
//     // (cas rare mais possible)
//   }
//   // Si 0 phases en cours → message d'avertissement déjà géré dans le HTML

//   this.cdr.detectChanges();
//   input.value = '';
// }
//  onPhaseFileChange(phaseId: number | null) {
//   this.documentModeles = [];
//   this.selectedModeleId = null;
//   this.chatDocsPhase = [];

//   if (!phaseId) return;

//   this.loadingModeles = true;
//   this.loadingChatDocs = true;
//   this.cdr.detectChanges();

// this.chatService.getDocumentModelesByPhase(phaseId).subscribe({
//   next: (res) => {
//     console.log('MODELES RAW:', res);
//     // L'API retourne DocumentModeleDTO[] avec { id, nom, documents[] }
//     // ou parfois { idDocumentModele, nomDocument, documents[] }
//     // On normalise pour être sûr
//     this.documentModeles = (res ?? []).map((m: any) => ({
//       id: m.id ?? m.idDocumentModele,
//       nom: m.nom ?? m.nomDocument
//     }));
//     console.log('MODELES NORMALISES:', this.documentModeles);
//     this.loadingModeles = false;
//     this.cdr.detectChanges();
//   },
//   error: (err) => {
//     console.error('MODELES ERROR:', err);
//     this.documentModeles = [];
//     this.loadingModeles = false;
//     this.cdr.detectChanges();
//   }
// });

//   // Charger les docs chat de cette phase
//   // On réutilise le service document via chatService ou un appel HTTP direct
//   // Ajout d'un endpoint dans AiChatService :
//   this.chatService.getChatDocsByPhase(phaseId).subscribe({
//     next: (docs) => {
//       this.chatDocsPhase = docs.filter((d: any) =>
//         d.reference?.startsWith('CHAT')
//       );
//       this.loadingChatDocs = false;
//       this.cdr.detectChanges();
//     },
//     error: () => {
//       this.chatDocsPhase = [];
//       this.loadingChatDocs = false;
//       this.cdr.detectChanges();
//     }
//   });
// }
//   closeFileModal() {
//     this.showFileUploadModal = false;
//     this.pendingFile = null;
//     this.selectedModeleId = null;
//     this.selectedPhaseIdForFile = null;
//     this.fileCommentaire = '';
//     this.documentModeles = [];
//     this.isUploadingFile = false;
//     this.cdr.detectChanges();
//   }
 
//   confirmFileUpload() {
//     if (!this.pendingFile) return;
 
//     this.isUploadingFile = true;
//     this.cdr.detectChanges();
 
//     const formData = new FormData();
//     formData.append('file', this.pendingFile);
//     formData.append('projetId', this.projetSelectionne.idProjet.toString());
//     formData.append('senderId', this.senderId!.toString());
 
//     // Envoyer phaseId si sélectionné
//     if (this.selectedPhaseIdForFile) {
//       formData.append('phaseId', this.selectedPhaseIdForFile.toString());
//     }
 
//     // Envoyer documentModeleId + commentaire si modèle sélectionné
//     if (this.selectedModeleId) {
//       formData.append('documentModeleId', this.selectedModeleId.toString());
//       formData.append('commentaire', this.fileCommentaire || '');
//     }
 
//     this.chatService.uploadFile(formData).subscribe({
//       next: (msg) => {
//         this.messages.push({
//           content: msg.content,
//           sender: {
//             id: this.senderId,
//             prenom: this.currentUser?.prenom,
//             nom: this.currentUser?.nom
//           },
//           type: 'FILE',
//           fileName: msg.fileName,
//           filePath: msg.filePath,
//           linkedToDocument: !!this.selectedModeleId
//         });
 
//         // Notifier refresh documents si lié à une phase
//         if (this.selectedPhaseIdForFile) {
//           this.tacheEventService.notifierTacheCreee(this.selectedPhaseIdForFile);
//         }
 
//         this.isUploadingFile = false;
//         this.closeFileModal();
//         this.cdr.detectChanges();
//         this.scrollToBottom();
//       },
//       error: () => {
//         this.isUploadingFile = false;
//         this.cdr.detectChanges();
//         alert('Erreur upload fichier');
//       }
//     });
//   }
 
//   // ===== SEND MESSAGE =====
 
//   sendMessage() {
//     if (!this.inputMessage.trim()) return;
//     if (!this.projetSelectionne) return;
//     if (!this.senderId) return;
//     if (this.isSending || this.isLoading) return;
 
//     this.isSending = true;
//     this.isLoading = true;
 
//     const messageText = this.inputMessage.trim();
//     const payload = {
//       message: messageText,
//       projetId: this.projetSelectionne.idProjet,
//       senderId: this.senderId
//     };
 
//     this.inputMessage = '';
//     this.showSuggestions = false;
 
//     this.messages.push({
//       content: messageText,
//       sender: {
//         id: this.senderId,
//         prenom: this.currentUser?.prenom,
//         nom: this.currentUser?.nom
//       },
//       type: 'TEXT'
//     });
//     this.cdr.detectChanges();
//     this.scrollToBottom();
 
//     this.chatService.sendMessage(payload).subscribe({
//       next: (res) => {
//         if (res.reply) {
//           this.messages.push({ content: res.reply, sender: null, type: 'TEXT' });
//           if (res.phaseId) {
//             this.tacheEventService.notifierTacheCreee(res.phaseId);
//           }
//         }
//         this.isLoading = false;
//         this.isSending = false;
//         this.cdr.detectChanges();
//         this.scrollToBottom();
//       },
//       error: () => {
//         this.isLoading = false;
//         this.isSending = false;
//         this.cdr.detectChanges();
//       }
//     });
//   }
 
//   // ===== MENTIONS =====
 
//   onInputChange() {
//     const text = this.inputMessage;
//     const atIndex = text.lastIndexOf('@');
//     if (atIndex === -1) { this.showSuggestions = false; return; }
//     const query = text.substring(atIndex + 1).toLowerCase();
//     this.mentionSuggestions = query.length === 0
//       ? this.usersProjet
//       : this.usersProjet.filter((u: any) =>
//           u.prenom?.toLowerCase().startsWith(query) ||
//           u.nom?.toLowerCase().startsWith(query)
//         );
//     this.showSuggestions = this.mentionSuggestions.length > 0;
//   }
 
//   selectMention(user: any) {
//     const atIndex = this.inputMessage.lastIndexOf('@');
//     this.inputMessage = this.inputMessage.substring(0, atIndex) + '@' + user.prenom + ' ';
//     this.showSuggestions = false;
//   }
 
//   closeSuggestions() {
//     setTimeout(() => { this.showSuggestions = false; }, 200);
//   }
 
//   onKeyDown(event: KeyboardEvent) {
//     if (event.key === 'Escape') { this.showSuggestions = false; return; }
//     if (event.key === 'Enter' && !event.shiftKey && !this.showSuggestions) {
//       event.preventDefault();
//       event.stopPropagation();
//       this.sendMessage();
//     }
//   }
 
//   // ===== UTILS =====
 
//   formatContent(content: string): string {
//     if (!content) return '';
//     return content
//       .replace(/@(\w+)/g, '<span class="mention">@$1</span>')
//       .replace(/\n/g, '<br>');
//   }
 
//   scrollToBottom() {
//     setTimeout(() => {
//       const box = document.querySelector('.chat-messages');
//       if (box) box.scrollTop = box.scrollHeight;
//     }, 100);
//   }
// clearMessages() {
//   if (!this.projetSelectionne) return;
//   if (!confirm('Supprimer tout l\'historique ?')) return;

//   this.chatService.clearHistory(this.projetSelectionne.idProjet).subscribe({
//     next: () => {
//       this.messages = [];
//       this.cdr.detectChanges();
//     },
//     error: () => alert('Erreur lors de la suppression')
//   });
// }
//   downloadFile(fileName: string) {
//   this.chatService.downloadFile(fileName).subscribe({
//     next: (blob) => {
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = fileName;
//       a.click();
//       URL.revokeObjectURL(url);
//     },
//     error: () => alert('Erreur téléchargement')
//   });
// }

// getDisplayName(fileName: string): string {
//   if (!fileName) return '';
//   const parts = fileName.split('_');
//   return parts.length > 1 ? parts.slice(1).join('_') : fileName;
// }

// onSearch() {
//   if (!this.projetSelectionne) return;
//   const q = this.searchQuery.trim();

//   if (!q) {
//     this.loadHistory();
//     return;
//   }

//   this.isSearching = true;
//   this.chatService.searchSemantic(this.projetSelectionne.idProjet, q).subscribe({
//     next: (res) => {
//       this.messages = res.map((m: any) => ({
//         content: m.content,
//         sender: m.sender || null,
//         type: m.type || 'TEXT',
//         fileName: m.fileName,
//         filePath: m.filePath,
//         linkedToDocument: false
//       }));
//       this.isSearching = false;
//       this.cdr.detectChanges();
//     },
//     error: () => { this.isSearching = false; }
//   });
// }

// clearSearch() {
//   this.searchQuery = '';
//   this.loadHistory();
// }

// }
