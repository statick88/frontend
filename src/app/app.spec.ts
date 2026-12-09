import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import { App } from './app';
import { routes } from './app.routes';
import { DistributionApiService } from './distribution-api.service';
import { ProductsApiService } from './products-api.service';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideLocationMocks(),
        provideRouter(routes),
      ],
    })
      .overrideProvider(DistributionApiService, { useValue: { list: () => of([]) } })
      .overrideProvider(ProductsApiService, { useValue: { list: () => of([]) } })
      .compileComponents();

    fixture = TestBed.createComponent(App);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('redirects the root path to the public dashboard and marks its semantic link current', async () => {
    await router.navigateByUrl('/');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Supply and distribution dashboard',
    );
    expect(fixture.nativeElement.querySelector('a[aria-current="page"]')?.getAttribute('href')).toBe(
      '/dashboard',
    );
  });

  it.each([
    ['/dashboard', 'Supply and distribution dashboard', ['Supply recommendations', 'Distribution tracking']],
    ['/recommendations', 'Supply recommendations', ['Supply and distribution dashboard', 'Distribution tracking']],
    ['/distribution', 'Distribution tracking', ['Supply and distribution dashboard', 'Supply recommendations']],
    ['/products', 'Products', ['Supply and distribution dashboard', 'Supply recommendations', 'Distribution tracking']],
  ])('renders only the %s public view and marks its link current', async (path, expectedContent, absentHeadings) => {
    await router.navigateByUrl(path);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(expectedContent);
    for (const heading of absentHeadings) {
      expect(fixture.nativeElement.textContent).not.toContain(heading);
    }

    const currentLinks = fixture.nativeElement.querySelectorAll('nav a[aria-current="page"]');
    expect(currentLinks).toHaveLength(1);
    expect(currentLinks[0].getAttribute('href')).toBe(path);
  });

  it.each([
    ['/dashboard', 'Supply and distribution dashboard'],
    ['/recommendations', 'Supply recommendations'],
    ['/distribution', 'Distribution tracking'],
    ['/products', 'Products'],
  ])('navigates to %s when its public link is clicked', async (path, expectedContent) => {
    (fixture.nativeElement.querySelector(`nav a[href="${path}"]`) as HTMLAnchorElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(expectedContent);
    expect(fixture.nativeElement.querySelector('nav a[aria-current="page"]')?.getAttribute('href')).toBe(path);
  });

  it.each([
    '/dashboard/not-available',
    '/recommendations/unavailable',
    '/distribution/missing',
  ])('keeps no public link current for nested unavailable route %s', async (path) => {
    await router.navigateByUrl(path);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Page not found');
    expect(fixture.nativeElement.querySelectorAll('nav a')).toHaveLength(4);
    expect(fixture.nativeElement.querySelectorAll('nav a[aria-current="page"]')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).not.toContain('Supply and distribution dashboard');
    expect(fixture.nativeElement.textContent).not.toContain('Supply recommendations');
    expect(fixture.nativeElement.textContent).not.toContain('Distribution tracking');
  });

  it('keeps the shell navigation on an unknown route, renders no public view, and returns to the dashboard', async () => {
    await router.navigateByUrl('/not-available');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Page not found');
    expect(fixture.nativeElement.querySelectorAll('nav a')).toHaveLength(4);
    expect(fixture.nativeElement.querySelectorAll('nav a[aria-current="page"]')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).not.toContain('Supply and distribution dashboard');
    expect(fixture.nativeElement.textContent).not.toContain('Supply recommendations');
    expect(fixture.nativeElement.textContent).not.toContain('Distribution tracking');

    (fixture.nativeElement.querySelector('main a[href="/dashboard"]') as HTMLAnchorElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Supply and distribution dashboard',
    );
  });
});
