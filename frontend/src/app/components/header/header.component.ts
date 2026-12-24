import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BagService } from '../../services/bag.service';

const CATEGORY_LINKS = [
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Fashion & Clothing', slug: 'fashion-and-clothing' },
  { name: 'Home & Kitchen', slug: 'home-and-kitchen' },
  { name: 'Beauty & Cosmetics', slug: 'beauty-and-cosmetics' },
  { name: 'Sports & Fitness', slug: 'sports-and-fitness' },
];

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  readonly auth = inject(AuthService);
  readonly bag = inject(BagService);
  private readonly router = inject(Router);

  readonly categories = CATEGORY_LINKS;

  readonly firstName = computed(() => {
    const fullName = this.auth.user()?.full_name?.trim() || '';
    return fullName.split(/\s+/)[0] || '';
  });

  async handleLogout(): Promise<void> {
    await this.auth.logout();
    this.router.navigate(['/']);
  }
}
