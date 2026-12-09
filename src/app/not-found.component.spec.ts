import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { provideRouter } from '@angular/router';

import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  let fixture: ComponentFixture<NotFoundComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFoundComponent],
      providers: [provideLocationMocks(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(NotFoundComponent);
    fixture.detectChanges();
  });

  it('offers a semantic return link to the dashboard', () => {
    const link = fixture.nativeElement.querySelector('a[href="/dashboard"]') as HTMLAnchorElement;

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Page not found');
    expect(link.textContent).toContain('Return to dashboard');
  });
});
