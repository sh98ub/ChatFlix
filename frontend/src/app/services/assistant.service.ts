import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { BagItem } from '../models';

@Injectable({ providedIn: 'root' })
export class AssistantService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');

  async sendMessage(
    message: string,
    options: { bagItems?: BagItem[]; token?: string; signal?: AbortSignal } = {}
  ): Promise<{ reply: string }> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (options.token) {
      headers['Authorization'] = `Bearer ${options.token}`;
    }

    const sanitizedBag = (options.bagItems ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      price: Number(item.price),
      quantity: Math.max(1, Number(item.quantity) || 1),
    }));

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/assistant/message`, {
        method: 'POST',
        headers,
        signal: options.signal,
        body: JSON.stringify({
          message,
          bag_items: sanitizedBag,
        }),
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw err;
      }
      throw new Error(
        'Sorry, I could not reach the assistant right now. Please try again.'
      );
    }

    if (!response.ok) {
      throw new Error(
        'Sorry, I could not process that message right now. Please try again.'
      );
    }

    try {
      const data = await response.json();
      if (!data || typeof data.reply !== 'string') {
        throw new Error('Invalid response');
      }
      return data as { reply: string };
    } catch {
      throw new Error(
        'Sorry, I could not read the assistant response. Please try again.'
      );
    }
  }
}
