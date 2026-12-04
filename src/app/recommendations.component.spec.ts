import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { RecommendationsApiService, type RecommendationRequest } from './recommendations-api.service';
import { RecommendationsComponent } from './recommendations.component';

describe('RecommendationsComponent', () => {
  let fixture: ComponentFixture<RecommendationsComponent>;
  const api = { recommend: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [RecommendationsComponent],
    })
      .overrideProvider(RecommendationsApiService, { useValue: api })
      .compileComponents();
  });

  it('shows a loading state while recommendations are requested', () => {
    const result = new Subject<{ recommendations: readonly [] }>();
    api.recommend.mockReturnValue(result);
    fixture = TestBed.createComponent(RecommendationsComponent);

    fixture.componentInstance.load(request);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Loading recommendations…');
  });

  it('renders a valid REVIEW recommendation', () => {
    api.recommend.mockReturnValue(of({ recommendations: [recommendation] }));
    fixture = TestBed.createComponent(RecommendationsComponent);

    fixture.componentInstance.load(request);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('product-1');
    expect(text).toContain('loja-1');
    expect(text).toContain('REVIEW');
    expect(text).toContain(recommendation.explanation);
  });

  it('shows an empty state only after a valid empty response', () => {
    api.recommend.mockReturnValue(of({ recommendations: [] }));
    fixture = TestBed.createComponent(RecommendationsComponent);

    fixture.componentInstance.load(request);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No recommendations are available.');
  });

  it('identifies a contract-invalid response as an error instead of a recommendation', () => {
    api.recommend.mockReturnValue(throwError(() => new Error('invalid contract')));
    fixture = TestBed.createComponent(RecommendationsComponent);

    fixture.componentInstance.load(request);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Recommendation data is unavailable.');
    expect(text).not.toContain('No recommendations are available.');
  });

  it('shows an integration error without retaining a previous recommendation', () => {
    api.recommend.mockReturnValueOnce(of({ recommendations: [recommendation] })).mockReturnValueOnce(throwError(() => new Error('network')));
    fixture = TestBed.createComponent(RecommendationsComponent);

    fixture.componentInstance.load(request);
    fixture.detectChanges();
    fixture.componentInstance.load(request);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Recommendation data is unavailable.');
    expect(text).not.toContain(recommendation.explanation);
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
