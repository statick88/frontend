import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { App } from './app';
import { DistributionApiService } from './distribution-api.service';

describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .overrideProvider(DistributionApiService, { useValue: { list: () => of([]) } })
      .compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  it('hosts the supply and distribution dashboard', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Supply and distribution dashboard',
    );
  });
});
