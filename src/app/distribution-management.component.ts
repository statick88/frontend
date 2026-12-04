import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { DistributionApiService, type Distribution, type DistributionStatus } from './distribution-api.service';

@Component({
  selector: 'app-distribution-management',
  standalone: true,
  template: `
    <section aria-labelledby="distribution-title">
      <h2 id="distribution-title">Distribution tracking</h2>

      <form (submit)="create(orderId.value); $event.preventDefault()">
        <label for="order-id">Order ID</label>
        <input #orderId id="order-id" name="orderId" required type="text" />
        <button type="submit" [disabled]="loading()">Create distribution</button>
      </form>

      @if (loading()) {
        <p aria-live="polite">Loading distributions…</p>
      }

      @if (error()) {
        <p aria-live="assertive" role="alert">{{ error() }}</p>
      }

      @if (!loading() && !error() && distributions().length === 0) {
        <p aria-live="polite">No distributions are available.</p>
      }

      @if (distributions().length > 0) {
        <ul aria-label="Distributions">
          @for (distribution of distributions(); track distribution.id) {
            <li>
              <dl>
                <div><dt>Distribution ID</dt><dd>{{ distribution.id }}</dd></div>
                <div><dt>Order ID</dt><dd>{{ distribution.orderId }}</dd></div>
                <div><dt>Status</dt><dd>{{ distribution.status }}</dd></div>
              </dl>
              @if (nextStatus(distribution.status); as next) {
                <button
                  type="button"
                  [attr.data-distribution-id]="distribution.id"
                  [disabled]="loading()"
                  (click)="moveForward(distribution, next)"
                >
                  Move to {{ statusLabel(next) }}
                </button>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DistributionManagementComponent {
  private readonly api = inject(DistributionApiService);

  readonly distributions = signal<readonly Distribution[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.load();
  }

  create(orderId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.create(orderId).subscribe({
      next: (distribution) => {
        this.distributions.update((items) => [...items, distribution]);
        this.loading.set(false);
      },
      error: (error: unknown) => this.handleError(error, 'The requested distribution operation was rejected.'),
    });
  }

  moveForward(distribution: Distribution, status: DistributionStatus): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.updateStatus(distribution.id, status).subscribe({
      next: (updated) => {
        this.distributions.update((items) => items.map((item) => (item.id === updated.id ? updated : item)));
        this.loading.set(false);
      },
      error: (error: unknown) => this.handleError(error, 'The requested distribution operation was rejected.'),
    });
  }

  nextStatus(status: DistributionStatus): DistributionStatus | undefined {
    if (status === 'pending') return 'in_transit';
    if (status === 'in_transit') return 'delivered';
    return undefined;
  }

  statusLabel(status: DistributionStatus): string {
    return status === 'in_transit' ? 'in transit' : 'delivered';
  }

  private load(): void {
    this.api.list().subscribe({
      next: (items) => {
        this.distributions.set(items);
        this.loading.set(false);
      },
      error: (error: unknown) => this.handleError(error, 'Distribution data is unavailable.'),
    });
  }

  private handleError(error: unknown, fallback: string): void {
    this.loading.set(false);
    this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'The requested distribution was not found.' : fallback);
  }
}
