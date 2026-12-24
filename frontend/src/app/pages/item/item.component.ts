import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ProductTileComponent } from '../../components/product-tile/product-tile.component';
import { BagService } from '../../services/bag.service';
import { CatalogService, NotFoundError } from '../../services/catalog.service';
import { Product, formatPrice } from '../../models';

@Component({
  selector: 'app-item',
  imports: [RouterLink, ProductTileComponent],
  templateUrl: './item.component.html',
})
export class ItemComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);
  private readonly bag = inject(BagService);
  private routeSub?: Subscription;
  private addedTimer: ReturnType<typeof setTimeout> | null = null;

  readonly item = signal<Product | null>(null);
  readonly categorySlug = signal('');
  readonly relatedItems = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal('');
  readonly justAdded = signal(false);

  readonly quantityInBag = computed(() => {
    const current = this.item();
    return current ? this.bag.quantityInBag(current.id) : 0;
  });

  formatPrice = formatPrice;

  ngOnInit(): void {
    // Re-load whenever the :id parameter changes (e.g. clicking a related item).
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const id = params.get('id') || '';
      this.loadItem(id);
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    if (this.addedTimer) {
      clearTimeout(this.addedTimer);
    }
  }

  handleAdd(): void {
    const current = this.item();
    if (!current) return;

    this.bag.addItem(current);
    this.justAdded.set(true);
    if (this.addedTimer) {
      clearTimeout(this.addedTimer);
    }
    this.addedTimer = setTimeout(() => {
      this.justAdded.set(false);
      this.addedTimer = null;
    }, 1200);
  }

  private async loadItem(id: string): Promise<void> {
    this.loading.set(true);
    this.notFound.set(false);
    this.error.set('');
    this.relatedItems.set([]);
    this.categorySlug.set('');

    try {
      const data = await this.catalog.getProductById(id);
      this.item.set(data);

      try {
        const [categories, sameCategory] = await Promise.all([
          this.catalog.getCategories(),
          this.catalog.getProducts({ category: data.category }),
        ]);
        const match = categories.find((c) => c.name === data.category);
        this.categorySlug.set(match ? match.slug : '');
        this.relatedItems.set(
          sameCategory.filter((entry) => entry.id !== data.id).slice(0, 3)
        );
      } catch {
        // Related items are optional; keep the page usable.
      }
    } catch (err: any) {
      if (err instanceof NotFoundError || err?.isNotFound) {
        this.notFound.set(true);
      } else {
        this.error.set(
          err?.message || 'Could not load this item right now. Please try again.'
        );
      }
    } finally {
      this.loading.set(false);
    }
  }
}
