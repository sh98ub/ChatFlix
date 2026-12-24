import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductTileComponent } from '../../components/product-tile/product-tile.component';
import { CatalogService } from '../../services/catalog.service';
import { Category, Product } from '../../models';

const CATEGORY_PREVIEW_IMAGE: Record<string, string> = {
  electronics: '/images/smartphone.svg',
  'fashion-and-clothing': '/images/jacket.svg',
  'home-and-kitchen': '/images/air-fryer.svg',
  'beauty-and-cosmetics': '/images/perfume.svg',
  'sports-and-fitness': '/images/dumbbells.svg',
};

@Component({
  selector: 'app-shop',
  imports: [RouterLink, FormsModule, ProductTileComponent],
  templateUrl: './shop.component.html',
})
export class ShopComponent implements OnInit {
  private readonly catalog = inject(CatalogService);

  readonly items = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly searchQuery = signal('');
  readonly selectedCategory = signal('all');
  readonly stockFilter = signal('all');
  readonly sortBy = signal('featured');

  readonly visibleItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();
    const stock = this.stockFilter();
    const sort = this.sortBy();

    const filtered = this.items().filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (stock === 'in_stock' && !item.in_stock) return false;
      if (stock === 'sold_out' && item.in_stock) return false;
      if (query) {
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesDesc = item.description.toLowerCase().includes(query);
        const matchesCat = (item.category || '').toLowerCase().includes(query);
        if (!matchesName && !matchesDesc && !matchesCat) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'price_asc') return a.price - b.price;
      if (sort === 'price_desc') return b.price - a.price;
      return a.id - b.id;
    });
  });

  readonly hasActiveFilters = computed(
    () =>
      Boolean(this.searchQuery()) ||
      this.selectedCategory() !== 'all' ||
      this.stockFilter() !== 'all' ||
      this.sortBy() !== 'featured'
  );

  ngOnInit(): void {
    this.loadStorefront();
  }

  getCategoryImage(slug: string): string {
    return CATEGORY_PREVIEW_IMAGE[slug] || '/images/pour-over-set.svg';
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('all');
    this.stockFilter.set('all');
    this.sortBy.set('featured');
  }

  private async loadStorefront(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [catalogData, categoryData] = await Promise.all([
        this.catalog.getProducts(),
        this.catalog.getCategories(),
      ]);
      this.items.set(Array.isArray(catalogData) ? catalogData : []);
      this.categories.set(Array.isArray(categoryData) ? categoryData : []);
    } catch (err: any) {
      this.error.set(
        err?.message || 'Could not load the collection right now. Please try again.'
      );
    } finally {
      this.loading.set(false);
    }
  }
}
