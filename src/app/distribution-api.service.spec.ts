import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { DistributionApiService } from './distribution-api.service';

describe('DistributionApiService', () => {
  let service: DistributionApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DistributionApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates a pending distribution without sending a status', () => {
    let receivedStatus: string | undefined;
    service.create('00000000-0000-4000-8000-000000000001').subscribe((distribution) => {
      receivedStatus = distribution.status;
    });

    const request = http.expectOne('/api/distributions');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ orderId: '00000000-0000-4000-8000-000000000001' });
    request.flush(pendingDistribution);

    expect(receivedStatus).toBe('pending');
  });

  it('lists contract-valid distributions', () => {
    let receivedId: string | undefined;
    service.list().subscribe(([distribution]) => {
      receivedId = distribution.id;
    });

    const request = http.expectOne('/api/distributions');
    expect(request.request.method).toBe('GET');
    request.flush({ distributions: [pendingDistribution] });

    expect(receivedId).toBe(pendingDistribution.id);
  });

  it('rejects a malformed backend response', () => {
    let receivedError: unknown;
    service.list().subscribe({ error: (error: unknown) => (receivedError = error) });

    http.expectOne('/api/distributions').flush({ distributions: [{ ...pendingDistribution, status: 'unknown' }] });

    expect(receivedError).toBeInstanceOf(Error);
  });

  it('updates only to the requested forward status and preserves backend errors', () => {
    let receivedStatus: string | undefined;
    service.updateStatus(pendingDistribution.id, 'in_transit').subscribe((distribution) => {
      receivedStatus = distribution.status;
    });

    const request = http.expectOne(`/api/distributions/${pendingDistribution.id}`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'in_transit' });
    request.flush({ ...pendingDistribution, status: 'in_transit' });
    expect(receivedStatus).toBe('in_transit');

    let statusCode: number | undefined;
    service.get('00000000-0000-4000-8000-000000000099').subscribe({
      error: (error: { status: number }) => (statusCode = error.status),
    });
    http.expectOne('/api/distributions/00000000-0000-4000-8000-000000000099').flush('Not found', { status: 404, statusText: 'Not Found' });
    expect(statusCode).toBe(404);
  });
});

const pendingDistribution = {
  id: '00000000-0000-4000-8000-000000000010',
  orderId: '00000000-0000-4000-8000-000000000001',
  status: 'pending' as const,
};
