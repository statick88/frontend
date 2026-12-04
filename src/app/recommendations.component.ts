import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import {
  RecommendationsApiService,
  type Recommendation,
  type RecommendationRequest,
} from './recommendations-api.service';

@Component({
  selector: 'app-recommendations',
  standalone: true,
  template: `
    <section aria-labelledby="recommendations-title">
      <h2 id="recommendations-title">Supply recommendations</h2>

      @if (loading()) {
        <p aria-live="polite">Loading recommendations…</p>
      } @else if (error()) {
        <p aria-live="assertive" role="alert">{{ error() }}</p>
      } @else if (!requested()) {
        <p aria-live="polite">Recommendations require an approved supply request.</p>
      } @else if (recommendations().length === 0) {
        <p aria-live="polite">No recommendations are available.</p>
      } @else {
        <ul aria-label="Supply recommendations">
          @for (recommendation of recommendations(); track recommendation.productId + recommendation.locationId) {
            <li>
              <dl>
                <div><dt>Product</dt><dd>{{ recommendation.productId }}</dd></div>
                <div><dt>Location</dt><dd>{{ recommendation.locationId }}</dd></div>
                <div><dt>Action</dt><dd>{{ recommendation.action }}</dd></div>
                <div><dt>Explanation</dt><dd>{{ recommendation.explanation }}</dd></div>
              </dl>
            </li>
          }
        </ul>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecommendationsComponent {
  private readonly api = inject(RecommendationsApiService);

  readonly recommendations = signal<readonly Recommendation[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly requested = signal(false);

  load(request: RecommendationRequest): void {
    this.loading.set(true);
    this.error.set(null);
    this.recommendations.set([]);
    this.requested.set(true);

    this.api.recommend(request).subscribe({
      next: ({ recommendations }) => {
        this.recommendations.set(recommendations);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.recommendations.set([]);
        this.error.set('Recommendation data is unavailable.');
      },
    });
  }
}
