import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { type Product, type ProductUpdate, ProductsApiService } from './products-api.service';

type ProductField = 'name' | 'category';
type ProductDraft = Pick<Product, 'name' | 'category'>;
type ProductFieldErrors = Partial<Record<ProductField, string>>;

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
              <form (submit)="save(product); $event.preventDefault()">
                <label [for]="'product-name-' + product.id">Name</label>
                <input
                  #name
                  [attr.aria-describedby]="fieldError(product.id, 'name') ? 'product-name-error-' + product.id : null"
                  [attr.aria-invalid]="fieldError(product.id, 'name') ? 'true' : null"
                  [disabled]="loading()"
                  [id]="'product-name-' + product.id"
                  [value]="draft(product).name"
                  name="name"
                  type="text"
                  (input)="updateDraft(product.id, 'name', name.value)"
                />
                @if (fieldError(product.id, 'name'); as nameError) {
                  <p [id]="'product-name-error-' + product.id" role="alert">{{ nameError }}</p>
                }

                <label [for]="'product-category-' + product.id">Category</label>
                <input
                  #category
                  [attr.aria-describedby]="fieldError(product.id, 'category') ? 'product-category-error-' + product.id : null"
                  [attr.aria-invalid]="fieldError(product.id, 'category') ? 'true' : null"
                  [disabled]="loading()"
                  [id]="'product-category-' + product.id"
                  [value]="draft(product).category"
                  name="category"
                  type="text"
                  (input)="updateDraft(product.id, 'category', category.value)"
                />
                @if (fieldError(product.id, 'category'); as categoryError) {
                  <p [id]="'product-category-error-' + product.id" role="alert">{{ categoryError }}</p>
                }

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
  readonly drafts = signal<Record<string, ProductDraft>>({});
  readonly fieldErrors = signal<Record<string, ProductFieldErrors>>({});

  constructor() {
    this.load();
  }

  draft(product: Product): ProductDraft {
    return this.drafts()[product.id] ?? product;
  }

  fieldError(productId: string, field: ProductField): string | undefined {
    return this.fieldErrors()[productId]?.[field];
  }

  updateDraft(productId: string, field: ProductField, value: string): void {
    this.drafts.update((drafts) => ({
      ...drafts,
      [productId]: { ...(drafts[productId] ?? this.productById(productId)), [field]: value },
    }));
    this.clearFieldError(productId, field);
  }

  save(product: Product): void {
    const draft = this.draft(product);
    const errors = validateProductDraft(draft);
    if (Object.keys(errors).length > 0) {
      this.fieldErrors.update((fieldErrors) => ({ ...fieldErrors, [product.id]: errors }));
      return;
    }

    const update = productUpdate(product, draft.name, draft.category);
    if (!update) return;

    this.loading.set(true);
    this.error.set(null);
    this.api.update(product.id, update).subscribe({
      next: (updated) => {
        this.products.update((items) => items.map((item) => (item.id === updated.id ? updated : item)));
        this.removeDraft(product.id);
        this.clearFieldErrors(product.id);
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

  private productById(productId: string): ProductDraft {
    const product = this.products().find((item) => item.id === productId);
    if (!product) throw new Error('Product draft is not available.');
    return product;
  }

  private clearFieldError(productId: string, field: ProductField): void {
    const errors = this.fieldErrors()[productId];
    if (!errors?.[field]) return;

    const remaining = { ...errors };
    delete remaining[field];
    this.fieldErrors.update((fieldErrors) => ({ ...fieldErrors, [productId]: remaining }));
  }

  private clearFieldErrors(productId: string): void {
    this.fieldErrors.update((fieldErrors) => {
      const remaining = { ...fieldErrors };
      delete remaining[productId];
      return remaining;
    });
  }

  private removeDraft(productId: string): void {
    this.drafts.update((drafts) => {
      const remaining = { ...drafts };
      delete remaining[productId];
      return remaining;
    });
  }
}

function validateProductDraft(draft: ProductDraft): ProductFieldErrors {
  const errors: ProductFieldErrors = {};
  const nameError = validateRequiredString(draft.name, 'Name', 160);
  const categoryError = validateRequiredString(draft.category, 'Category', 80);

  if (nameError) errors.name = nameError;
  if (categoryError) errors.category = categoryError;
  return errors;
}

function validateRequiredString(value: string, label: string, maximumCodePoints: number): string | undefined {
  if (value.trim().length === 0) return `${label} is required.`;
  if (value !== value.trim()) return `${label} must not include leading or trailing whitespace.`;
  if (Array.from(value).length > maximumCodePoints) return `${label} must contain at most ${maximumCodePoints} characters.`;
  return undefined;
}

function productUpdate(product: Product, name: string, category: string): ProductUpdate | undefined {
  const nameChanged = name !== product.name;
  const categoryChanged = category !== product.category;

  if (nameChanged && categoryChanged) return { name, category };
  if (nameChanged) return { name };
  if (categoryChanged) return { category };
  return undefined;
}
