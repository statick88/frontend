import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { ProductsApiService } from './products-api.service';
import { ProductManagementComponent } from './product-management.component';

describe('ProductManagementComponent', () => {
  let fixture: ComponentFixture<ProductManagementComponent>;
  const api = {
    list: vi.fn(),
    update: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    api.list.mockReturnValue(of([product]));
    await TestBed.configureTestingModule({
      imports: [ProductManagementComponent],
    })
      .overrideProvider(ProductsApiService, { useValue: api })
      .compileComponents();
  });

  it('renders products returned by the approved API', () => {
    fixture = TestBed.createComponent(ProductManagementComponent);
    fixture.detectChanges();

    const summary = fixture.nativeElement.querySelector(`[data-product-summary="${product.id}"]`) as HTMLElement;
    expect(summary.textContent).toContain(product.name);
    expect(summary.textContent).toContain(product.category);
  });

  it('replaces a product only after the API accepts its edit', () => {
    const updated = { ...product, name: 'Updated product' };
    api.update.mockReturnValue(of(updated));
    fixture = TestBed.createComponent(ProductManagementComponent);
    fixture.detectChanges();

    const name = fixture.nativeElement.querySelector(`#product-name-${product.id}`) as HTMLInputElement;
    name.value = updated.name;
    name.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector(`button[data-product-id="${product.id}"]`) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(api.update).toHaveBeenCalledWith(product.id, { name: updated.name });
    expect((fixture.nativeElement.querySelector(`[data-product-summary="${product.id}"]`) as HTMLElement).textContent).toContain(updated.name);
  });

  it('sends only the changed category to the API', () => {
    const updated = { ...product, category: 'Updated category' };
    api.update.mockReturnValue(of(updated));
    fixture = TestBed.createComponent(ProductManagementComponent);
    fixture.detectChanges();

    const category = fixture.nativeElement.querySelector(`#product-category-${product.id}`) as HTMLInputElement;
    category.value = updated.category;
    category.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector(`button[data-product-id="${product.id}"]`) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(api.update).toHaveBeenCalledWith(product.id, { category: updated.category });
    expect((fixture.nativeElement.querySelector(`[data-product-summary="${product.id}"]`) as HTMLElement).textContent).toContain(updated.category);
  });

  it('shows a name validation error without losing a valid category draft', () => {
    fixture = TestBed.createComponent(ProductManagementComponent);
    fixture.detectChanges();

    const name = fixture.nativeElement.querySelector(`#product-name-${product.id}`) as HTMLInputElement;
    const category = fixture.nativeElement.querySelector(`#product-category-${product.id}`) as HTMLInputElement;
    name.value = '   ';
    name.dispatchEvent(new Event('input'));
    category.value = 'Valid category draft';
    category.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector(`button[data-product-id="${product.id}"]`) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(api.update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Name is required.');
    expect(category.value).toBe('Valid category draft');
  });

  it('shows a category validation error without losing a valid name draft', () => {
    fixture = TestBed.createComponent(ProductManagementComponent);
    fixture.detectChanges();

    const name = fixture.nativeElement.querySelector(`#product-name-${product.id}`) as HTMLInputElement;
    const category = fixture.nativeElement.querySelector(`#product-category-${product.id}`) as HTMLInputElement;
    name.value = 'Valid name draft';
    name.dispatchEvent(new Event('input'));
    category.value = ' Category with spaces ';
    category.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector(`button[data-product-id="${product.id}"]`) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(api.update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Category must not include leading or trailing whitespace.');
    expect(name.value).toBe('Valid name draft');
  });

  it('preserves the displayed product and field drafts after a rejected edit', () => {
    api.update.mockReturnValue(throwError(() => ({ status: 400 })));
    fixture = TestBed.createComponent(ProductManagementComponent);
    fixture.detectChanges();

    const name = fixture.nativeElement.querySelector(`#product-name-${product.id}`) as HTMLInputElement;
    name.value = 'Rejected product';
    name.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector(`button[data-product-id="${product.id}"]`) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('The product update was rejected.');
    expect((fixture.nativeElement.querySelector(`[data-product-summary="${product.id}"]`) as HTMLElement).textContent).toContain(product.name);
    expect(name.value).toBe('Rejected product');
  });
});

const product = {
  id: '00000000-0000-4000-8000-000000000010',
  name: 'Starter product',
  category: 'Starter category',
};
