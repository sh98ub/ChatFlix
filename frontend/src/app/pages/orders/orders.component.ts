import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CatalogService } from '../../services/catalog.service';
import { OrdersService } from '../../services/orders.service';
import { Order, formatPrice } from '../../models';

@Component({
  selector: 'app-orders',
  imports: [RouterLink],
  templateUrl: './orders.component.html',
})
export class OrdersComponent {
  readonly auth = inject(AuthService);
  private readonly ordersService = inject(OrdersService);
  private readonly catalogService = inject(CatalogService);

  readonly orders = signal<Order[]>([]);
  readonly imagesById = signal<Record<number, string>>({});
  readonly isLoading = signal(true);
  readonly error = signal('');

  formatPrice = formatPrice;

  constructor() {
    // Load orders automatically once auth finishes checking the saved session.
    effect(() => {
      if (this.auth.isLoading()) {
        return;
      }
      if (!this.auth.isAuthenticated()) {
        this.orders.set([]);
        this.isLoading.set(false);
        return;
      }
      this.loadOrders();
    });
  }

  formatOrderDate(isoValue: string): string {
    const date = new Date(isoValue);
    if (Number.isNaN(date.getTime())) {
      return isoValue;
    }
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  totalItems(order: Order): number {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  lineTotal(price: number, quantity: number): number {
    return Math.round(price * quantity * 100) / 100;
  }

  getItemImage(itemId: number): string {
    return this.imagesById()[itemId] || '';
  }

  async loadOrders(): Promise<void> {
    const token = this.auth.token();
    if (!token) {
      this.orders.set([]);
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.error.set('');

    try {
      const [ordersData, catalogData] = await Promise.all([
        this.ordersService.getMyOrders(token, 50),
        this.catalogService.getProducts().catch(() => []),
      ]);

      const imageMap: Record<number, string> = {};
      for (const item of catalogData) {
        imageMap[item.id] = item.image;
      }

      this.orders.set(Array.isArray(ordersData) ? ordersData : []);
      this.imagesById.set(imageMap);
    } catch (err: any) {
      this.error.set(
        err?.message || 'Could not load your orders right now. Please try again.'
      );
    } finally {
      this.isLoading.set(false);
    }
  }
}
