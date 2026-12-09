import {
  HttpResponse,
  provideHttpClient,
  type HttpInterceptorFn,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, tap } from 'rxjs';
import { expect, it } from 'vitest';

import { ProductsApiService } from './products-api.service';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

it('persists a synthetic UUID fixture through the real Products API', async () => {
  const origin = integrationOrigin();
  const createdAt = new Date().toISOString();
  const initialName = `UUID HTTP fixture ${createdAt}`;
  const updatedName = `${initialName} updated`;
  const creation = await fetch(`${origin}/api/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: initialName, category: 'Synthetic integration fixture' }),
  });

  expect(creation.status).toBe(201);
  const created = await creation.json() as { id?: unknown };
  expect(typeof created.id).toBe('string');
  expect(created.id).toMatch(uuidPattern);
  expect(created.id).toMatch(/[a-f]/i);

  const canonicalId = created.id as string;
  const uppercaseId = canonicalId.toUpperCase();
  expect(uppercaseId).not.toBe(canonicalId);

  let patchStatus: number | undefined;
  const loopbackTransport: HttpInterceptorFn = (request, next) => {
    expect(request.method).toBe('PATCH');
    expect(request.url).toBe(`/api/products/${uppercaseId}`);
    return next(request.clone({ url: `${origin}${request.url}` })).pipe(
      tap((event) => {
        if (event instanceof HttpResponse) {
          patchStatus = event.status;
        }
      }),
    );
  };

  TestBed.configureTestingModule({
    providers: [provideHttpClient(withFetch(), withInterceptors([loopbackTransport]))],
  });
  const service = TestBed.inject(ProductsApiService);
  const updated = await firstValueFrom(service.update(uppercaseId, { name: updatedName }));

  expect(patchStatus).toBe(200);
  expect(updated).toMatchObject({ id: canonicalId, name: updatedName });

  const persisted = await fetch(`${origin}/api/products/${canonicalId}`);
  expect(persisted.status).toBe(200);
  expect(await persisted.json()).toMatchObject({ id: canonicalId, name: updatedName });
  console.info('PRODUCTS_HTTP_INTEGRATION', JSON.stringify({
    createdAt, fixtureId: canonicalId, returnedId: updated.id,
    postStatus: creation.status, patchStatus, getStatus: persisted.status, updatedName,
  }));
}, 15000);

function integrationOrigin(): string {
  const runtime = globalThis as unknown as { process?: { env?: Record<string, string | undefined> } };
  const value = runtime.process?.env?.['PRODUCTS_API_INTEGRATION_ORIGIN'];
  if (!value) {
    throw new Error('Set PRODUCTS_API_INTEGRATION_ORIGIN to an explicit loopback HTTP origin.');
  }

  const url = new URL(value);
  const isLoopback = url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  if (
    url.protocol !== 'http:' ||
    !isLoopback ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  ) {
    throw new Error('PRODUCTS_API_INTEGRATION_ORIGIN must be an explicit loopback HTTP origin.');
  }

  return url.origin;
}
