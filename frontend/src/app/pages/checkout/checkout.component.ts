import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BagService } from '../../services/bag.service';
import { OrdersService } from '../../services/orders.service';
import { formatPrice } from '../../models';

interface CheckoutErrors {
  fullName?: string;
  email?: string;
  mobile?: string;
  address?: string;
}

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, FormsModule],
  templateUrl: './checkout.component.html',
})
export class CheckoutComponent {
  readonly bag = inject(BagService);
  readonly auth = inject(AuthService);
  private readonly ordersService = inject(OrdersService);

  readonly orderConfirmed = signal(false);
  readonly orderReference = signal('');
  readonly confirmedName = signal('');

  readonly fullName = signal(this.auth.user()?.full_name || '');
  readonly email = signal(this.auth.user()?.email || '');
  readonly mobile = signal('');
  readonly address = signal('');
  readonly errors = signal<CheckoutErrors>({});
  readonly submitError = signal('');
  readonly isSubmitting = signal(false);

  formatPrice = formatPrice;

  constructor() {
    // Auto-fill name and email when the signed-in user finishes loading.
    effect(() => {
      const user = this.auth.user();
      if (user) {
        if (!this.fullName()) this.fullName.set(user.full_name || '');
        if (!this.email()) this.email.set(user.email || '');
      }
    });
  }

  lineTotal(price: number, quantity: number): number {
    return Math.round(price * quantity * 100) / 100;
  }

  private validateForm(): CheckoutErrors {
    const nextErrors: CheckoutErrors = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const mobilePattern = /^\d{10}$/;

    if (!this.fullName().trim()) {
      nextErrors.fullName = 'Full name is required.';
    }

    if (!this.email().trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!emailPattern.test(this.email().trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!this.mobile().trim()) {
      nextErrors.mobile = 'Mobile number is required.';
    } else if (!mobilePattern.test(this.mobile().trim())) {
      nextErrors.mobile = 'Mobile number must be exactly 10 digits.';
    }

    if (!this.address().trim()) {
      nextErrors.address = 'Delivery address is required.';
    }

    return nextErrors;
  }

  async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.submitError.set('');
    const validationErrors = this.validateForm();
    this.errors.set(validationErrors);

    if (Object.keys(validationErrors).length !== 0) {
      return;
    }

    this.isSubmitting.set(true);
    try {
      const order = await this.ordersService.createOrder(
        {
          fullName: this.fullName().trim(),
          email: this.email().trim(),
          mobile: this.mobile().trim(),
          address: this.address().trim(),
          items: this.bag.items(),
        },
        this.auth.token()
      );
      this.orderReference.set(order.order_ref);
      this.confirmedName.set(order.full_name);
      this.bag.clearBag();
      this.orderConfirmed.set(true);
    } catch (err: any) {
      this.submitError.set(
        err?.message || 'Could not place your order right now. Please try again.'
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
