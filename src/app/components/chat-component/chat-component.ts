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
   @Input() receiverId!: number;
  @Input() receiverName: string = '';
  @ViewChild('messagesEnd') messagesEnd!: ElementRef;

  currentUserId!: number;
  messages: any[] = [];
  newMessage = '';

  private subscription!: Subscription;

  // 🎤 Audio
  isRecording = false;
  private mediaRecorder!: MediaRecorder;
  private audioChunks: Blob[] = [];
  private stream!: MediaStream;

  baseUrl = environment.apiUrl.replace('/api/v1', '');

  constructor(
    private chatService : ChatService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.currentUserId = this.authService.getUserId()!;

    this.subscription = this.chatService.onMessage().subscribe(msg => {
      const ok =
        (msg.senderId === this.receiverId && msg.receiverId === this.currentUserId) ||
        (msg.senderId === this.currentUserId && msg.receiverId === this.receiverId);

      if (!ok) return;

      const exists = this.messages.some(m =>
        m.senderId === msg.senderId &&
        m.content === msg.content &&
        m.type === msg.type
      );

      if (!exists) {
        this.messages.push(msg);
        this.cdr.detectChanges();
        this.scrollToBottom();
      }
    });

    if (this.receiverId) {
      this.loadConversation();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['receiverId'] && !changes['receiverId'].firstChange) {
      this.messages = [];
      this.cdr.detectChanges();
      this.loadConversation();
    }
  }

  loadConversation(): void {
    this.chatService.getConversation(this.currentUserId, this.receiverId)
      .subscribe({
        next: (data) => {
          this.messages = data;
          this.cdr.detectChanges();
          this.scrollToBottom();
        }
      });
  }

  // =========================
  // 💬 TEXT
  // =========================
  sendText(): void {
    const content = this.newMessage.trim();
    if (!content) return;

    const msg = {
      senderId: this.currentUserId,
      receiverId: this.receiverId,
      content,
      type: 'TEXT',
      sentAt: new Date().toISOString(),
      senderNom: 'Moi'
    };

    this.messages.push(msg);
    this.cdr.detectChanges();
    this.scrollToBottom();

    this.chatService.sendMessage(this.currentUserId, this.receiverId, content);

    this.newMessage = '';
  }

  // =========================
  // 🎤 AUDIO RECORD
  // =========================
  async startRecording(): Promise<void> {
    if (this.isRecording) return;

    try {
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

    } catch (err) {
      console.error('Micro error:', err);
      alert('Autorisation microphone requise');
    }
  }

  stopRecording(): void {
    if (!this.isRecording || !this.mediaRecorder) return;

    this.mediaRecorder.stop();
    this.isRecording = false;
    this.cdr.detectChanges();
  }

  sendAudio(): void {
    if (!this.audioChunks.length) return;

    const blob = new Blob(this.audioChunks, { type: 'audio/webm' });

    this.chatService.sendAudio(this.currentUserId, this.receiverId, blob)
      .subscribe({
        next: (res) => {
          console.log('🎤 Audio envoyé', res);
          this.cdr.detectChanges();
        },
        error: (err) => console.error(err)
      });
  }

  // =========================
  scrollToBottom(): void {
    setTimeout(() => {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }

  isMine(msg: any): boolean {
    return msg.senderId === this.currentUserId;
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
// @Input() receiverId!: number;
//   @Input() receiverName: string = '';
//   @ViewChild('messagesEnd') messagesEnd!: ElementRef;

//   currentUserId!: number;

//   messages: any[] = [];
//   newMessage = '';

//   private subscription!: Subscription;

//   // 🎤 Audio
//   isRecording = false;
//   private mediaRecorder!: MediaRecorder;
//   private audioChunks: Blob[] = [];
//   private stream!: MediaStream;

//   baseUrl = environment.apiUrl.replace('/api/v1', '');

//   constructor(
//     private chatService: ChatService,
//     private authService: AuthService
//   ) {}

//   ngOnInit(): void {
//     this.currentUserId = this.authService.getUserId()!;

//     this.subscription = this.chatService.onMessage().subscribe(msg => {

//       const ok =
//         (msg.senderId === this.receiverId && msg.receiverId === this.currentUserId) ||
//         (msg.senderId === this.currentUserId && msg.receiverId === this.receiverId);

//       if (!ok) return;

//       const exists = this.messages.some(m =>
//         m.senderId === msg.senderId &&
//         m.content === msg.content &&
//         m.type === msg.type
//       );

//       if (!exists) {
//         this.messages.push(msg);
//         this.scrollToBottom();
//       }
//     });

//     if (this.receiverId) {
//       this.loadConversation();
//     }
//   }

//   ngOnChanges(changes: SimpleChanges): void {
//     if (changes['receiverId'] && !changes['receiverId'].firstChange) {
//       this.messages = [];
//       this.loadConversation();
//     }
//   }

//   loadConversation(): void {
//     this.chatService.getConversation(this.currentUserId, this.receiverId)
//       .subscribe({
//         next: (data) => {
//           this.messages = data;
//           this.scrollToBottom();
//         }
//       });
//   }

//   // =========================
//   // 💬 TEXT
//   // =========================
//   sendText(): void {
//     const content = this.newMessage.trim();
//     if (!content) return;

//     const msg = {
//       senderId: this.currentUserId,
//       receiverId: this.receiverId,
//       content,
//       type: 'TEXT',
//       sentAt: new Date().toISOString(),
//       senderNom: 'Moi'
//     };

//     this.messages.push(msg);
//     this.scrollToBottom();

//     this.chatService.sendMessage(this.currentUserId, this.receiverId, content);

//     this.newMessage = '';
//   }

//   // =========================
//   // 🎤 AUDIO RECORD
//   // =========================
//   async startRecording(): Promise<void> {
//     if (this.isRecording) return;

//     try {
//       this.audioChunks = [];

//       this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

//       this.mediaRecorder = new MediaRecorder(this.stream);

//       this.mediaRecorder.ondataavailable = (e) => {
//         this.audioChunks.push(e.data);
//       };

//       this.mediaRecorder.onstop = () => {
//         this.stream.getTracks().forEach(t => t.stop());
//         this.sendAudio();
//       };

//       this.mediaRecorder.start();
//       this.isRecording = true;

//     } catch (err) {
//       console.error('Micro error:', err);
//       alert('Autorisation microphone requise');
//     }
//   }

//   stopRecording(): void {
//     if (!this.isRecording || !this.mediaRecorder) return;

//     this.mediaRecorder.stop();
//     this.isRecording = false;
//   }

//   sendAudio(): void {
//     if (!this.audioChunks.length) return;

//     const blob = new Blob(this.audioChunks, { type: 'audio/webm' });

//     this.chatService.sendAudio(this.currentUserId, this.receiverId, blob)
//       .subscribe({
//         next: (res) => {
//           console.log('🎤 Audio envoyé', res);
//         },
//         error: (err) => console.error(err)
//       });
//   }

//   // =========================
//   scrollToBottom(): void {
//     setTimeout(() => {
//       this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
//     }, 100);
//   }

//   isMine(msg: any): boolean {
//     return msg.senderId === this.currentUserId;
//   }

//   ngOnDestroy(): void {
//     this.subscription?.unsubscribe();
//   }
// }