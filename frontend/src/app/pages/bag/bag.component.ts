import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BagService } from '../../services/bag.service';
import { formatPrice } from '../../models';

@Component({
  selector: 'app-bag',
  imports: [RouterLink],
  templateUrl: './bag.component.html',
})
export class BagComponent {
  readonly bag = inject(BagService);
  formatPrice = formatPrice;

  lineTotal(price: number, quantity: number): number {
    return Math.round(price * quantity * 100) / 100;
  }
}
