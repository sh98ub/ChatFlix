import { Component, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BagService } from '../../services/bag.service';
import { Product, formatPrice } from '../../models';

@Component({
  selector: 'app-product-tile',
  imports: [RouterLink],
  templateUrl: './product-tile.component.html',
})
export class ProductTileComponent implements OnDestroy {
  readonly item = input.required<Product>();

  private readonly bagService = inject(BagService);
  readonly justAdded = signal(false);
  private addedTimer: ReturnType<typeof setTimeout> | null = null;

  readonly quantityInBag = computed(() =>
    this.bagService.quantityInBag(this.item().id)
  );

  formatPrice = formatPrice;

  handleAdd(): void {
    this.bagService.addItem(this.item());
    this.justAdded.set(true);

    if (this.addedTimer) {
      clearTimeout(this.addedTimer);
    }
    this.addedTimer = setTimeout(() => {
      this.justAdded.set(false);
      this.addedTimer = null;
    }, 1200);
  }

  ngOnDestroy(): void {
    if (this.addedTimer) {
      clearTimeout(this.addedTimer);
    }
  }
}
