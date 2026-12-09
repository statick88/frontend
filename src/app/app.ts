import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header>
      <nav aria-label="Public navigation">
        <a routerLink="/dashboard" routerLinkActive="active" [routerLinkActiveOptions]="publicLinkMatchOptions" ariaCurrentWhenActive="page">Dashboard</a>
        <a routerLink="/recommendations" routerLinkActive="active" [routerLinkActiveOptions]="publicLinkMatchOptions" ariaCurrentWhenActive="page">Recommendations</a>
        <a routerLink="/distribution" routerLinkActive="active" [routerLinkActiveOptions]="publicLinkMatchOptions" ariaCurrentWhenActive="page">Distribution</a>
        <a routerLink="/products" routerLinkActive="active" [routerLinkActiveOptions]="publicLinkMatchOptions" ariaCurrentWhenActive="page">Products</a>
      </nav>
    </header>
    <router-outlet />
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1rem;
    }

    a.active {
      font-weight: 600;
      text-decoration-thickness: 0.15em;
    }

    a:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: 2px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly publicLinkMatchOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };
}
