import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  ApprovedIndicator,
  SupplyDashboardComponent,
} from './supply-dashboard.component';

describe('SupplyDashboardComponent', () => {
  let fixture: ComponentFixture<SupplyDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplyDashboardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SupplyDashboardComponent);
  });

  it('distinguishes loading from empty results', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]').textContent)
      .toContain('Loading approved indicators');
    expect(fixture.nativeElement.querySelector('main').getAttribute('aria-busy'))
      .toBe('true');
    expect(fixture.nativeElement.textContent)
      .not.toContain('No approved indicators are available.');

    fixture.componentRef.setInput('loading', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('main').getAttribute('aria-busy'))
      .toBe('false');
    expect(fixture.nativeElement.textContent)
      .toContain('No approved indicators are available.');
  });

  it('hides previous results during loading and shows the completed result', () => {
    fixture.componentRef.setInput('indicators', [completeIndicator]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Fulfillment rate');

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Fulfillment rate');
    expect(fixture.nativeElement.textContent).not.toContain('96');

    fixture.componentRef.setInput('loading', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Fulfillment rate');
    expect(fixture.nativeElement.textContent).toContain('96');
  });

  it('keeps an origin error visible even when loading is also set', () => {
    fixture.componentRef.setInput('indicators', [completeIndicator]);
    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('error', 'Approved indicators could not be retrieved.');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent)
      .toContain('Approved indicators could not be retrieved.');
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('main').getAttribute('aria-busy'))
      .toBe('false');
    expect(fixture.nativeElement.textContent).not.toContain('Fulfillment rate');
  });

  it('renders every required field for a complete approved indicator', () => {
    fixture.componentRef.setInput('indicators', [completeIndicator]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Fulfillment rate');
    expect(text).toContain('April 2026');
    expect(text).toContain('%');
    expect(text).toContain('Analytics service');
    expect(text).toContain('96');
  });

  it('shows an empty state when the approved collection is empty', () => {
    fixture.componentRef.setInput('indicators', []);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No approved indicators are available.',
    );
  });

  it('identifies incomplete data without inventing a value', () => {
    fixture.componentRef.setInput('indicators', [
      {
        ...completeIndicator,
        state: 'INCOMPLETE',
        value: undefined,
        missingFields: ['value'],
      },
    ]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Incomplete data');
    expect(text).toContain('Value unavailable');
    expect(text).not.toContain('96');
  });

  it('clears rendered indicators when the analytics origin fails', () => {
    fixture.componentRef.setInput('indicators', [completeIndicator]);
    fixture.detectChanges();

    fixture.componentRef.setInput('error', 'Approved indicators could not be retrieved.');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Approved indicators could not be retrieved.');
    expect(text).not.toContain('Fulfillment rate');
  });
});

const completeIndicator: ApprovedIndicator = {
  id: 'fulfillment-rate',
  name: 'Fulfillment rate',
  period: { label: 'April 2026' },
  unit: '%',
  source: { name: 'Analytics service' },
  state: 'COMPLETE',
  value: 96,
};
