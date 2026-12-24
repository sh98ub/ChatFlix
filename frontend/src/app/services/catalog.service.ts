import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Category, Product } from '../models';

export class NotFoundError extends Error {
  isNotFound = true;
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');

  async getProducts(options?: { category?: string; search?: string }): Promise<Product[]> {
    const params = new URLSearchParams();
    if (options?.category) {
      params.set('category', options.category);
    }
    if (options?.search) {
      params.set('search', options.search);
    }
    const query = params.toString();
    const url = query
      ? `${this.baseUrl}/api/catalog?${query}`
      : `${this.baseUrl}/api/catalog`;

    let response: Response;
    try {
      response = await fetch(url);
    } catch {
      throw new Error('Could not load the collection right now. Please try again.');
    }

    if (!response.ok) {
      throw new Error('Could not load the collection right now. Please try again.');
    }

    try {
      return (await response.json()) as Product[];
    } catch {
      throw new Error('Could not load the collection right now. Please try again.');
    }
  }

  async getCategories(): Promise<Category[]> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/catalog/categories`);
    } catch {
      throw new Error('Could not load categories right now. Please try again.');
    }

    if (!response.ok) {
      throw new Error('Could not load categories right now. Please try again.');
    }

    try {
      return (await response.json()) as Category[];
    } catch {
      throw new Error('Could not load categories right now. Please try again.');
    }
  }

  async getProductById(id: string | number): Promise<Product> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/catalog/${encodeURIComponent(String(id))}`);
    } catch {
      throw new Error('Could not load this item right now. Please try again.');
    }

    if (response.status === 404) {
      throw new NotFoundError('This item could not be found.');
    }

    if (!response.ok) {
      throw new Error('Could not load this item right now. Please try again.');
    }

    try {
      return (await response.json()) as Product;
    } catch {
      throw new Error('Could not load this item right now. Please try again.');
    }
  }
}
