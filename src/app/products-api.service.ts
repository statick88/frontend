import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly category: string;
}

export type ProductUpdate =
  | { readonly name: string; readonly category?: string }
  | { readonly name?: string; readonly category: string };

export class ProductContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProductContractError';
  }
}

@Injectable({ providedIn: 'root' })
export class ProductsApiService {
  private readonly http = inject(HttpClient);
  private readonly productsUrl = '/api/products';

  list(): Observable<readonly Product[]> {
    return this.http.get<unknown>(this.productsUrl).pipe(map(parseProductList));
  }

  update(id: string, update: ProductUpdate): Observable<Product> {
    return this.http
      .patch<unknown>(`${this.productsUrl}/${id}`, update)
      .pipe(map((value) => parseUpdatedProduct(id, value)));
  }
}

function parseProductList(value: unknown): readonly Product[] {
  if (!isRecord(value) || !Array.isArray(value['products'])) {
    throw new ProductContractError('The product list response does not match the approved contract.');
  }

  return value['products'].map(parseProduct);
}

function parseProduct(value: unknown): Product {
  if (
    !isRecord(value) ||
    !isUuid(value['id']) ||
    !isTrimmedRequiredString(value['name'], 160) ||
    !isTrimmedRequiredString(value['category'], 80)
  ) {
    throw new ProductContractError('The product response does not match the approved contract.');
  }

  return { id: value['id'], name: value['name'], category: value['category'] };
}

function parseUpdatedProduct(requestedId: string, value: unknown): Product {
  const product = parseProduct(value);
  if (product.id.toLowerCase() !== requestedId.toLowerCase()) {
    throw new ProductContractError('The updated product response does not match the requested product.');
  }
  return product;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isTrimmedRequiredString(value: unknown, maximumCodePoints: number): value is string {
  return typeof value === 'string' && value === value.trim() && value.length > 0 && Array.from(value).length <= maximumCodePoints;
}
