import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AssistantService } from '../../services/assistant.service';
import { AuthService } from '../../services/auth.service';
import { BagService } from '../../services/bag.service';
import { ChatMessage } from '../../models';

interface TextPart {
  text: string;
  bold: boolean;
}

const WELCOME_MESSAGE =
  'Hi! I can only help with the ChatFlix app — ask me about products, prices, availability, your bag, checkout, or recent orders.';

@Component({
  selector: 'app-help-chat',
  imports: [FormsModule],
  templateUrl: './help-chat.component.html',
})
export class HelpChatComponent implements OnDestroy {
  private readonly assistantService = inject(AssistantService);
  private readonly bagService = inject(BagService);
  private readonly authService = inject(AuthService);

  @ViewChild('messagesEnd') messagesEnd?: ElementRef<HTMLDivElement>;
  @ViewChild('chatInput') chatInput?: ElementRef<HTMLInputElement>;

  readonly quickPrompts = [
    "What's in my bag?",
    'Track my last order',
    'Recommend 3 items',
  ];

  readonly isOpen = signal(false);
  readonly messages = signal<ChatMessage[]>([
    { id: 1, sender: 'assistant', text: WELCOME_MESSAGE },
  ]);
  readonly inputValue = signal('');
  readonly isLoading = signal(false);
  readonly isRefreshing = signal(false);

  private requestId = 0;
  private abortController: AbortController | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  // Splits **bold** text into simple spans so we never use innerHTML.
  formatParts(text: string): TextPart[] {
    return text.split(/(\*\*[^*]+\*\*)/g).map((part) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return { text: part.slice(2, -2), bold: true };
      }
      return { text: part, bold: false };
    });
  }

  toggleOpen(): void {
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.scrollToBottom();
    }
  }

  handleRestart(): void {
    this.requestId += 1;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    this.messages.set([
      { id: Date.now(), sender: 'assistant', text: WELCOME_MESSAGE },
    ]);
    this.inputValue.set('');
    this.isLoading.set(false);
    this.isRefreshing.set(true);

    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }
    this.refreshTimer = setTimeout(() => {
      this.isRefreshing.set(false);
      this.refreshTimer = null;
    }, 350);

    setTimeout(() => this.chatInput?.nativeElement.focus(), 0);
  }

  async submitMessage(rawText: string): Promise<void> {
    const trimmed = rawText.trim();
    if (!trimmed || this.isLoading()) {
      return;
    }

    const currentRequestId = ++this.requestId;
    const controller = new AbortController();
    this.abortController = controller;

    this.messages.update((prev) => [
      ...prev,
      { id: Date.now(), sender: 'user', text: trimmed },
    ]);
    this.inputValue.set('');
    this.isLoading.set(true);
    this.scrollToBottom();

    try {
      const data = await this.assistantService.sendMessage(trimmed, {
        bagItems: this.bagService.items(),
        token: this.authService.token(),
        signal: controller.signal,
      });

      if (this.requestId !== currentRequestId) {
        return;
      }

      this.messages.update((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'assistant', text: data.reply },
      ]);
    } catch (err: any) {
      if (this.requestId !== currentRequestId || err?.name === 'AbortError') {
        return;
      }
      this.messages.update((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'assistant',
          text:
            err?.message ||
            'Sorry, something went wrong. Please try again in a moment.',
        },
      ]);
    } finally {
      if (this.requestId === currentRequestId) {
        this.abortController = null;
        this.isLoading.set(false);
        this.scrollToBottom();
      }
    }
  }

  handleSend(): void {
    this.submitMessage(this.inputValue());
  }

  handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.handleSend();
    }
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      this.messagesEnd?.nativeElement.scrollIntoView({ behavior: 'smooth' });
    }, 0);
  }

  ngOnDestroy(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }
  }
}
