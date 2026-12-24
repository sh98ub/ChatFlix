import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ProductTileComponent } from '../../components/product-tile/product-tile.component';
import { CatalogService } from '../../services/catalog.service';
import { Category, Product } from '../../models';

@Component({
  selector: 'app-category',
  imports: [RouterLink, FormsModule, ProductTileComponent],
  templateUrl: './category.component.html',
})
export class CategoryComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);
  private routeSub?: Subscription;

  readonly categoryInfo = signal<Category | null>(null);
  readonly items = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal('');

  readonly searchQuery = signal('');
  readonly stockFilter = signal('all');
  readonly sortBy = signal('featured');

  readonly visibleItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const stock = this.stockFilter();
    const sort = this.sortBy();

    const filtered = this.items().filter((item) => {
      if (stock === 'in_stock' && !item.in_stock) return false;
      if (stock === 'sold_out' && item.in_stock) return false;
      if (query) {
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesDesc = item.description.toLowerCase().includes(query);
        if (!matchesName && !matchesDesc) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'price_asc') return a.price - b.price;
      if (sort === 'price_desc') return b.price - a.price;
      return a.id - b.id;
    });
  });

  ngOnInit(): void {
    // Re-load whenever the :slug parameter in the URL changes.
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug') || '';
      this.loadCategory(slug);
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.stockFilter.set('all');
  }

  private async loadCategory(slug: string): Promise<void> {
    this.loading.set(true);
    this.notFound.set(false);
    this.error.set('');
    this.searchQuery.set('');
    this.stockFilter.set('all');
    this.sortBy.set('featured');

    try {
      const categories = await this.catalog.getCategories();
      const match = categories.find((cat) => cat.slug === slug);

      if (!match) {
        this.categoryInfo.set(null);
        this.notFound.set(true);
        return;
      }

      const categoryItems = await this.catalog.getProducts({ category: slug });
      this.categoryInfo.set(match);
      this.items.set(Array.isArray(categoryItems) ? categoryItems : []);
    } catch (err: any) {
      this.error.set(
        err?.message || 'Could not load this category right now. Please try again.'
      );
    } finally {
      this.loading.set(false);
    }
  }
}
