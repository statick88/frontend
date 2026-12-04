import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { RecommendationsApiService, type RecommendationRequest } from './recommendations-api.service';

describe('RecommendationsApiService', () => {
  let service: RecommendationsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RecommendationsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends the approved recommendation request and returns valid recommendations', () => {
    let receivedAction: string | undefined;
    service.recommend(request).subscribe(({ recommendations }) => {
      receivedAction = recommendations[0]?.action;
    });

    const pending = http.expectOne('/api/recommendations');
    expect(pending.request.method).toBe('POST');
    expect(pending.request.body).toEqual(request);
    pending.flush({ recommendations: [recommendation] });

    expect(receivedAction).toBe('REVIEW');
  });

  it('rejects a malformed recommendation response', () => {
    let receivedError: unknown;
    service.recommend(request).subscribe({ error: (error: unknown) => (receivedError = error) });

    http.expectOne('/api/recommendations').flush({ recommendations: [{ ...recommendation, action: 'BUY' }] });

    expect(receivedError).toBeInstanceOf(Error);
  });
});

const request: RecommendationRequest = {
  referenceDate: '2026-12-04',
  items: [{
    productId: 'product-1',
    locationId: 'loja-1',
    currentStock: 3,
    demandWindow: 10,
    leadTimeDays: 2,
  }],
};

const recommendation = {
  productId: 'product-1',
  locationId: 'loja-1',
  action: 'REVIEW' as const,
  explanation: 'Review the available stock before taking action.',
};
