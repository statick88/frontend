import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { type Product, type ProductUpdate, ProductsApiService } from './products-api.service';

@Component({
  selector: 'app-product-management',
  standalone: true,
  template: `
    <section aria-labelledby="products-title">
      <h2 id="products-title">Products</h2>

      @if (loading()) {
        <p aria-live="polite">Loading products…</p>
      }

      @if (error()) {
        <p aria-live="assertive" role="alert">{{ error() }}</p>
      }

      @if (!loading() && !error() && products().length === 0) {
        <p aria-live="polite">No products are available.</p>
      }

      @if (products().length > 0) {
        <ul aria-label="Products">
          @for (product of products(); track product.id) {
            <li>
              <dl [attr.data-product-summary]="product.id">
                <div><dt>Current name</dt><dd>{{ product.name }}</dd></div>
                <div><dt>Current category</dt><dd>{{ product.category }}</dd></div>
              </dl>
              <form (submit)="save(product, name.value, category.value); $event.preventDefault()">
                <label [for]="'product-name-' + product.id">Name</label>
                <input #name [id]="'product-name-' + product.id" [value]="product.name" name="name" type="text" />

                <label [for]="'product-category-' + product.id">Category</label>
                <input #category [id]="'product-category-' + product.id" [value]="product.category" name="category" type="text" />

                <button type="submit" [attr.data-product-id]="product.id" [disabled]="loading()">Save product</button>
              </form>
            </li>
          }
        </ul>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductManagementComponent {
  private readonly api = inject(ProductsApiService);

  readonly products = signal<readonly Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.load();
  }

  save(product: Product, name: string, category: string): void {
    const update = productUpdate(product, name, category);
    if (!update) return;

    this.loading.set(true);
    this.error.set(null);
    this.api.update(product.id, update).subscribe({
      next: (updated) => {
        this.products.update((items) => items.map((item) => (item.id === updated.id ? updated : item)));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('The product update was rejected.');
      },
    });
  }

  private load(): void {
    this.api.list().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Product data is unavailable.');
      },
    });
  }
}

function productUpdate(product: Product, name: string, category: string): ProductUpdate | undefined {
  const nameChanged = name !== product.name;
  const categoryChanged = category !== product.category;

  if (nameChanged && categoryChanged) return { name, category };
  if (nameChanged) return { name };
  if (categoryChanged) return { category };
  return undefined;
}
