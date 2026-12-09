import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ProductContractError, ProductsApiService } from './products-api.service';

describe('ProductsApiService', () => {
  let service: ProductsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists products from the approved endpoint', () => {
    let receivedName: string | undefined;
    service.list().subscribe(([product]) => (receivedName = product.name));

    const request = http.expectOne('/api/products');
    expect(request.request.method).toBe('GET');
    request.flush({ products: [product] });

    expect(receivedName).toBe(product.name);
  });

  it('updates a product name through PATCH without requiring a category', () => {
    let receivedName: string | undefined;
    service.update(product.id, { name: 'Updated product' }).subscribe((updated) => {
      receivedName = updated.name;
    });

    const request = http.expectOne(`/api/products/${product.id}`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ name: 'Updated product' });
    request.flush({ ...product, name: 'Updated product' });

    expect(receivedName).toBe('Updated product');
  });

  it('updates a product category through PATCH without requiring a name', () => {
    let receivedCategory: string | undefined;
    service.update(product.id, { category: 'Updated category' }).subscribe((updated) => {
      receivedCategory = updated.category;
    });

    const request = http.expectOne(`/api/products/${product.id}`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ category: 'Updated category' });
    request.flush({ ...product, category: 'Updated category' });

    expect(receivedCategory).toBe('Updated category');
  });

  it('rejects a valid-shaped PATCH response whose immutable identity differs from the requested product', () => {
    let receivedError: unknown;
    service.update(product.id, { name: product.name, category: product.category }).subscribe({
      error: (error: unknown) => (receivedError = error),
    });

    http.expectOne(`/api/products/${product.id}`).flush({ ...secondProduct });

    expect(receivedError).toBeInstanceOf(ProductContractError);
  });

  it('rejects malformed list responses while preserving generic HTTP rejections', () => {
    let malformedEnvelopeError: unknown;
    service.list().subscribe({ error: (error: unknown) => (malformedEnvelopeError = error) });
    http.expectOne('/api/products').flush({});
    expect(malformedEnvelopeError).toBeInstanceOf(ProductContractError);

    let malformedProductError: unknown;
    service.list().subscribe({ error: (error: unknown) => (malformedProductError = error) });
    http.expectOne('/api/products').flush({ products: [{ ...product, category: 3 }] });
    expect(malformedProductError).toBeInstanceOf(ProductContractError);

    let statusCode: number | undefined;
    service.update(product.id, { name: product.name, category: product.category }).subscribe({
      error: (error: { status: number }) => (statusCode = error.status),
    });
    http.expectOne(`/api/products/${product.id}`).flush('Not found', { status: 404, statusText: 'Not Found' });
    expect(statusCode).toBe(404);
  });
});

const product = {
  id: '00000000-0000-4000-8000-000000000010',
  name: 'Starter product',
  category: 'Starter category',
};

const secondProduct = {
  id: '00000000-0000-4000-8000-000000000011',
  name: 'Second product',
  category: 'Second category',
};
