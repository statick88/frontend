import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main aria-labelledby="not-found-title">
      <h1 id="not-found-title">Page not found</h1>
      <p>This public route is not available.</p>
      <a routerLink="/dashboard">Return to dashboard</a>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {}
