import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { BagItem, Order, extractErrorMessage } from '../models';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');

  async createOrder(
    payload: {
      fullName: string;
      email: string;
      mobile: string;
      address: string;
      items: BagItem[];
    },
    token?: string
  ): Promise<Order> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          full_name: payload.fullName,
          email: payload.email,
          mobile: payload.mobile,
          address: payload.address,
          items: payload.items.map((entry) => ({
            id: entry.id,
            quantity: entry.quantity,
          })),
        }),
      });
    } catch {
      throw new Error('Could not place your order right now. Please try again.');
    }

    if (!response.ok) {
      throw new Error(
        await extractErrorMessage(
          response,
          'Could not place your order right now. Please try again.'
        )
      );
    }

    return (await response.json()) as Order;
  }

  async getMyOrders(token: string, limit = 50): Promise<Order[]> {
    const params = new URLSearchParams({ limit: String(limit) });
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/orders?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      throw new Error('Could not load your orders right now. Please try again.');
    }

    if (!response.ok) {
      throw new Error(
        await extractErrorMessage(
          response,
          'Could not load your orders right now. Please try again.'
        )
      );
    }

    return (await response.json()) as Order[];
  }
}
