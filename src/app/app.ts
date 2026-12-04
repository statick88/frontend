import { ChangeDetectionStrategy, Component } from '@angular/core';

import { DistributionManagementComponent } from './distribution-management.component';
import { SupplyDashboardComponent } from './supply-dashboard.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DistributionManagementComponent, SupplyDashboardComponent],
  template: '<app-supply-dashboard /><app-distribution-management />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
