import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment.development';
import { ChatService } from '../../services/chat-service';

@Component({
  selector: 'app-chat-component',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat-component.html',
  styleUrl: './chat-component.css',
})
export class ChatComponent {
  searchQuery = '';
searchResults: any[] = [];

   @Input() receiverId!: number;
  @Input() receiverName: string = '';
  @Input() projetId!: number;

  @ViewChild('messagesEnd') messagesEnd!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;

  // =========================
  // DATA
  // =========================
  currentUserId!: number;
  messages: any[] = [];
  newMessage = '';
  aiSuggestion = '';

  baseUrl = environment.apiUrl.replace('/api/v1', '');

  // =========================
  // FILE + PHASE
  // =========================
  selectedFile!: File | null;
  showPhasePopup = false;
  phaseEnCours: any = null;
  selectedDocumentModeleId!: number;

  // =========================
  // SUBSCRIPTION
  // =========================
  private subscription!: Subscription;

  // =========================
  // AUDIO
  // =========================
  isRecording = false;
  private mediaRecorder!: MediaRecorder;
  private audioChunks: Blob[] = [];
  private stream!: MediaStream;

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  // ===================================================
  // INIT
  // ===================================================
  ngOnInit(): void {

    this.currentUserId = this.authService.getUserId()!;

    this.chatService.connect(this.currentUserId);
    this.chatService.subscribeToProject(this.projetId);

    this.subscription = this.chatService.onMessage().subscribe(msg => {

      if (msg.projetId !== this.projetId) return;

      const exists = this.messages.some(m =>
        m.senderId === msg.senderId &&
        m.sentAt === msg.sentAt &&
        m.type === msg.type
      );

      if (!exists) {
        this.messages.push(msg);
        this.cdr.detectChanges();
        this.scrollToBottom();
      }
    });

    if (this.receiverId && this.projetId) {
      this.loadConversation();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['receiverId'] && !changes['receiverId'].firstChange) {
      this.messages = [];
      this.aiSuggestion = '';
      this.cdr.detectChanges();
      this.loadConversation();
    }
  }

  // ===================================================
  // LOAD MESSAGES
  // ===================================================
  loadConversation(): void {
    this.chatService.getConversation(
      this.currentUserId,
      this.receiverId,
      this.projetId
    ).subscribe({
      next: (data) => {
        this.messages = data;
        this.cdr.detectChanges();
        this.scrollToBottom();
      }
    });
  }

  // ===================================================
  // TEXT MESSAGE
  // ===================================================
  sendText(): void {
    const content = this.newMessage.trim();
    if (!content) return;

    this.messages.push({
      senderId: this.currentUserId,
      receiverId: this.receiverId,
      content,
      type: 'TEXT',
      sentAt: new Date().toISOString()
    });

    this.chatService.sendMessage(
      this.currentUserId,
      this.receiverId,
      content,
      this.projetId
    );

    this.newMessage = '';
    this.scrollToBottom();
  }

  // ===================================================
  // FILE SELECT
  // ===================================================
  onFileSelected(event: Event): void {

    const input = event.target as HTMLInputElement;

    if (!input.files?.length) return;

    this.selectedFile = input.files[0];

    // 🔥 AI suggestion
    this.fetchAiSuggestion(this.selectedFile.name);

    // 🔥 check phase en cours
    this.chatService.getPhaseEnCours(this.projetId)
      .subscribe({
        next: (res: any) => {
          if (res?.found) {
            this.phaseEnCours = res;
            this.showPhasePopup = true;

            if (res.documentModeles?.length > 0) {
              this.selectedDocumentModeleId = res.documentModeles[0].id;
            }
          } else {
            // ❌ pas de phase → upload normal
            this.uploadFile(false);
          }
        }
      });

    input.value = '';
  }

  // ===================================================
  // UPLOAD FILE
  // ===================================================
  uploadFile(addToPhase: boolean): void {

    if (!this.selectedFile) return;

    this.chatService.sendFile(
      this.currentUserId,
      this.receiverId,
      this.projetId,
      this.selectedFile,
      addToPhase
    ).subscribe({
      next: () => {
        this.showPhasePopup = false;
        this.selectedFile = null;
      },
      error: (err) => console.error(err)
    });
  }

  // ===================================================
  // AI SUGGESTION
  // ===================================================
  fetchAiSuggestion(fileName: string): void {
    this.chatService.suggestPhase(this.projetId, fileName)
      .subscribe({
        next: (res) => {
          this.aiSuggestion = res.suggestion;
          this.cdr.detectChanges();
        },
        error: () => this.aiSuggestion = ''
      });
  }

  // ===================================================
  // AI ACTIONS (UI)
  // ===================================================
  acceptAiSuggestion(): void {
    this.uploadFile(true);
    this.aiSuggestion = '';
  }

  rejectAiSuggestion(): void {
    this.uploadFile(false);
    this.aiSuggestion = '';
    this.showPhasePopup = false;
  }

  // ===================================================
  // AUDIO
  // ===================================================
  async startRecording(): Promise<void> {
    if (this.isRecording) return;

    this.audioChunks = [];
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    this.mediaRecorder = new MediaRecorder(this.stream);

    this.mediaRecorder.ondataavailable = (e) => {
      this.audioChunks.push(e.data);
    };

    this.mediaRecorder.onstop = () => {
      this.stream.getTracks().forEach(t => t.stop());
      this.sendAudio();
    };

    this.mediaRecorder.start();
    this.isRecording = true;
    this.cdr.detectChanges();
  }

  stopRecording(): void {
    if (!this.isRecording) return;

    this.mediaRecorder.stop();
    this.isRecording = false;
    this.cdr.detectChanges();
  }

  sendAudio(): void {
    const blob = new Blob(this.audioChunks, { type: 'audio/webm' });

    this.chatService.sendAudio(
      this.currentUserId,
      this.receiverId,
      blob,
      this.projetId
    ).subscribe();
  }

  // ===================================================
  // UTIL
  // ===================================================
  openImage(url: string): void {
    window.open(url, '_blank');
  }

  scrollToBottom(): void {
    setTimeout(() => {
      this.messagesEnd?.nativeElement?.scrollIntoView({
        behavior: 'smooth'
      });
    }, 100);
  }

  isMine(msg: any): boolean {
    return msg.senderId === this.currentUserId;
  }

  onSearch(): void {
  if (!this.searchQuery.trim()) {
    this.searchResults = [];
    return;
  }

  this.chatService.searchSemantic(this.projetId, this.searchQuery.trim())
    .subscribe({
      next: (res) => {
        this.searchResults = res;
        this.cdr.detectChanges();
      },
      error: () => this.searchResults = []
    });
}

clearSearch(): void {
  this.searchQuery = '';
  this.searchResults = [];
}

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}