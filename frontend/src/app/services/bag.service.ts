import { Injectable, computed, signal } from '@angular/core';
import { BagItem, Product } from '../models';

const STORAGE_KEY = 'chatflix_bag';

@Injectable({ providedIn: 'root' })
export class BagService {
  readonly items = signal<BagItem[]>(this.loadFromStorage());

  readonly totalQuantity = computed(() =>
    this.items().reduce((sum, entry) => sum + entry.quantity, 0)
  );

  readonly subtotal = computed(() => {
    const raw = this.items().reduce(
      (sum, entry) => sum + entry.price * entry.quantity,
      0
    );
    return Math.round(raw * 100) / 100;
  });

  private sanitize(item: BagItem): BagItem {
    return {
      id: item.id,
      name: item.name,
      price: Number(item.price),
      image: item.image,
      quantity: Math.max(1, Number(item.quantity) || 1),
    };
  }

  private loadFromStorage(): BagItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (entry) =>
            entry &&
            typeof entry.id === 'number' &&
            typeof entry.name === 'string' &&
            typeof entry.price === 'number' &&
            typeof entry.image === 'string'
        )
        .map((entry) => this.sanitize(entry));
    } catch {
      return [];
    }
  }

  private saveToStorage(items: BagItem[]): void {
    try {
      if (items.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(items.map((item) => this.sanitize(item)))
        );
      }
    } catch {
      // Ignore storage errors so the app keeps working.
    }
  }

  private updateItems(nextItems: BagItem[]): void {
    this.items.set(nextItems);
    this.saveToStorage(nextItems);
  }

  quantityInBag(productId: number): number {
    const found = this.items().find((entry) => entry.id === productId);
    return found ? found.quantity : 0;
  }

  addItem(product: Product): void {
    const current = this.items();
    const existing = current.find((entry) => entry.id === product.id);
    if (existing) {
      this.updateItems(
        current.map((entry) =>
          entry.id === product.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        )
      );
    } else {
      this.updateItems([
        ...current,
        this.sanitize({
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: 1,
        }),
      ]);
    }
  }

  increaseQuantity(id: number): void {
    this.updateItems(
      this.items().map((entry) =>
        entry.id === id ? { ...entry, quantity: entry.quantity + 1 } : entry
      )
    );
  }

  decreaseQuantity(id: number): void {
    this.updateItems(
      this.items().map((entry) =>
        entry.id === id && entry.quantity > 1
          ? { ...entry, quantity: entry.quantity - 1 }
          : entry
      )
    );
  }

  removeItem(id: number): void {
    this.updateItems(this.items().filter((entry) => entry.id !== id));
  }

  clearBag(): void {
    this.updateItems([]);
  }
}
