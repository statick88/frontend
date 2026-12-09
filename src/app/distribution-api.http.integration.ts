import {
  HttpResponse,
  type HttpInterceptorFn,
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, tap } from 'rxjs';
import { expect, it } from 'vitest';

import { DistributionApiService, type Distribution } from './distribution-api.service';

it(
  'persists an existing distribution transition and rejects an absent distribution over HTTP',
  async () => {
    const origin = integrationOrigin();
    const httpResponses: HttpReceipt[] = [];
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withFetch(), withInterceptors([captureHttp(origin, httpResponses)]))],
    });
    const distributions = TestBed.inject(DistributionApiService);
    const product = await postFixture(origin, '/api/products', { name: `integration-${Date.now()}`, category: 'integration' });
    const order = await postFixture(origin, '/api/orders', { productId: product.id, quantity: 1 });
    const created = await firstValueFrom(distributions.create(order.id));
    expect(created).toMatchObject({ orderId: order.id, status: 'pending' });

    const transitioned = await firstValueFrom(distributions.updateStatus(created.id, 'in_transit'));
    expect(transitioned).toEqual({ id: created.id, orderId: order.id, status: 'in_transit' });
    const persisted = await firstValueFrom(distributions.get(created.id));
    expect(persisted).toEqual(transitioned);

    const beforeReject = await publicSnapshot(origin, distributions);
    expect(beforeReject.distributions).toContainEqual(transitioned);
    const absentId = globalThis.crypto.randomUUID();
    const getErrorStatus = await expectNotFound(firstValueFrom(distributions.get(absentId)));
    let rejectedNextCalls = 0;
    const patchErrorStatus = await expectNotFound(
      firstValueFrom(
        distributions.updateStatus(absentId, 'in_transit').pipe(tap({ next: () => (rejectedNextCalls += 1) })),
      ),
    );
    expect(rejectedNextCalls).toBe(0);
    const afterReject = await publicSnapshot(origin, distributions);
    expect(afterReject).toEqual(beforeReject);
    expect(httpResponses).toEqual(
      expect.arrayContaining([
        { method: 'POST', path: '/api/distributions', status: 201 },
        { method: 'PATCH', path: `/api/distributions/${created.id}`, status: 200 },
        { method: 'GET', path: `/api/distributions/${created.id}`, status: 200 },
      ]),
    );

    console.info(
      JSON.stringify({
        utc: new Date().toISOString(),
        fixture: { productId: product.id, orderId: order.id, distributionId: created.id },
        statuses: { product: product.status, order: order.status, httpResponses, getErrorStatus, patchErrorStatus },
        persistence: persisted,
        rejection: { id: absentId, nextCalls: rejectedNextCalls },
        snapshots: { beforeReject, afterReject },
        counts: { beforeReject: counts(beforeReject), afterReject: counts(afterReject) },
      }),
    );
  },
  30_000,
);

function captureHttp(origin: URL, receipts: HttpReceipt[]): HttpInterceptorFn {
  return (request, next) => {
    const url = new URL(request.url, origin);
    if (url.origin !== origin.origin) throw new Error('Refusing a request outside the configured loopback origin.');
    return next(request.clone({ url: url.toString() })).pipe(
      tap((event) => {
        if (event instanceof HttpResponse) receipts.push({ method: request.method, path: url.pathname, status: event.status });
      }),
    );
  };
}

async function postFixture(origin: URL, path: string, body: object): Promise<Fixture> {
  const response = await fetch(new URL(path, origin), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  expect(response.status).toBe(201);
  const value: unknown = await response.json();
  if (!isRecord(value) || typeof value['id'] !== 'string') throw new Error(`Unexpected ${path} create response.`);
  return { id: value['id'], status: response.status };
}

async function publicSnapshot(origin: URL, distributions: DistributionApiService): Promise<Snapshot> {
  const [products, orders, distributionItems] = await Promise.all([
    publicCollection(origin, '/api/products', 'products'),
    publicCollection(origin, '/api/orders', 'orders'),
    firstValueFrom(distributions.list()),
  ]);
  return { products, orders, distributions: distributionItems };
}

async function publicCollection(origin: URL, path: string, property: string): Promise<readonly unknown[]> {
  const response = await fetch(new URL(path, origin));
  expect(response.status).toBe(200);
  const value: unknown = await response.json();
  if (!isRecord(value) || !Array.isArray(value[property])) throw new Error(`Unexpected ${path} list response.`);
  return value[property];
}

async function expectNotFound(promise: Promise<unknown>): Promise<number> {
  try {
    await promise;
  } catch (error: unknown) {
    if (isRecord(error) && error['status'] === 404) return error['status'];
    throw error;
  }
  throw new Error('The absent distribution unexpectedly succeeded.');
}

function integrationOrigin(): URL {
  const processLike = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process;
  const value = processLike?.env?.['DISTRIBUTION_INTEGRATION_ORIGIN'];
  if (!value) throw new Error('Set DISTRIBUTION_INTEGRATION_ORIGIN to an explicit loopback HTTP origin.');
  const origin = new URL(value);
  if (
    origin.protocol !== 'http:' ||
    !['127.0.0.1', '[::1]'].includes(origin.hostname) ||
    origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash
  ) {
    throw new Error('DISTRIBUTION_INTEGRATION_ORIGIN must be a loopback HTTP origin without credentials, path, query, or hash.');
  }
  return origin;
}

function counts(snapshot: Snapshot): Record<keyof Snapshot, number> {
  return { products: snapshot.products.length, orders: snapshot.orders.length, distributions: snapshot.distributions.length };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

interface Fixture {
  readonly id: string;
  readonly status: number;
}
interface HttpReceipt {
  readonly method: string;
  readonly path: string;
  readonly status: number;
}
interface Snapshot {
  readonly products: readonly unknown[];
  readonly orders: readonly unknown[];
  readonly distributions: readonly Distribution[];
}
