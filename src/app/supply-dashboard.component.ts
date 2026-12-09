import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface ApprovedIndicator {
  readonly id: string;
  readonly name: string;
  readonly period: { readonly label: string };
  readonly unit: string;
  readonly source: { readonly name: string };
  readonly state: 'COMPLETE' | 'INCOMPLETE';
  readonly value?: number;
  readonly missingFields?: readonly string[];
}

@Component({
  selector: 'app-supply-dashboard',
  standalone: true,
  template: `
    <main aria-labelledby="dashboard-title" [attr.aria-busy]="loading() && !error()">
      <h1 id="dashboard-title">Supply and distribution dashboard</h1>

      @if (error()) {
        <section aria-live="assertive" role="alert">
          <h2>Indicator data is unavailable</h2>
          <p>{{ error() }}</p>
        </section>
      } @else if (loading()) {
        <section role="status" aria-live="polite">
          <h2>Loading approved indicators</h2>
        </section>
      } @else if (indicators().length === 0) {
        <section aria-live="polite">
          <h2>No approved indicators are available.</h2>
          <p>Approved analytical indicators will appear here when they are available.</p>
        </section>
      } @else {
        <section aria-label="Approved indicators">
          @for (indicator of indicators(); track indicator.id) {
            <article>
              <h2>{{ indicator.name }}</h2>
              <dl>
                <div>
                  <dt>Period</dt>
                  <dd>{{ indicator.period.label }}</dd>
                </div>
                <div>
                  <dt>Unit</dt>
                  <dd>{{ indicator.unit }}</dd>
                </div>
                <div>
                  <dt>Source</dt>
                  <dd>{{ indicator.source.name }}</dd>
                </div>
                <div>
                  <dt>Value</dt>
                  <dd>
                    @if (indicator.state === 'COMPLETE') {
                      {{ indicator.value }}
                    } @else {
                      Value unavailable
                    }
                  </dd>
                </div>
              </dl>
              @if (indicator.state === 'INCOMPLETE') {
                <p aria-live="polite"><strong>Incomplete data</strong></p>
              }
            </article>
          }
        </section>
      }
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupplyDashboardComponent {
  readonly indicators = input<readonly ApprovedIndicator[]>([]);
  readonly error = input<string | null>(null);
  readonly loading = input(false);
}
