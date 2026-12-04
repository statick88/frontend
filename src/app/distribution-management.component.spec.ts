import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { DistributionApiService } from './distribution-api.service';
import { DistributionManagementComponent } from './distribution-management.component';

describe('DistributionManagementComponent', () => {
  let fixture: ComponentFixture<DistributionManagementComponent>;
  const api = {
    list: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    api.list.mockReturnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [DistributionManagementComponent],
    })
      .overrideProvider(DistributionApiService, { useValue: api })
      .compileComponents();

  });

  it('shows an empty state after loading no distributions', () => {
    fixture = TestBed.createComponent(DistributionManagementComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No distributions are available.');
  });

  it('renders the order and only the next permitted status action', () => {
    api.list.mockReturnValue(of([pendingDistribution]));
    fixture = TestBed.createComponent(DistributionManagementComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain(pendingDistribution.orderId);
    expect(text).toContain('pending');
    expect(text).toContain('Move to in transit');
    expect(text).not.toContain('Move to delivered');
  });

  it('reports a rejected operation without displaying an unsaved transition', () => {
    api.list.mockReturnValue(of([pendingDistribution]));
    api.updateStatus.mockReturnValue(throwError(() => ({ status: 400 })));
    fixture = TestBed.createComponent(DistributionManagementComponent);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('button[data-distribution-id]') as HTMLButtonElement).click();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('The requested distribution operation was rejected.');
    expect(text).toContain('pending');
    expect(text).not.toContain('in_transit');
  });

  it('distinguishes an unavailable origin from an empty collection', () => {
    api.list.mockReturnValue(throwError(() => new Error('network')));
    fixture = TestBed.createComponent(DistributionManagementComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Distribution data is unavailable.');
    expect(fixture.nativeElement.textContent).not.toContain('No distributions are available.');
  });
});

const pendingDistribution = {
  id: '00000000-0000-4000-8000-000000000010',
  orderId: '00000000-0000-4000-8000-000000000001',
  status: 'pending' as const,
};
