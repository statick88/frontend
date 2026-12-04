import { ChangeDetectionStrategy, Component } from '@angular/core';

import { DistributionManagementComponent } from './distribution-management.component';
import { SupplyDashboardComponent } from './supply-dashboard.component';
import { RecommendationsComponent } from './recommendations.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DistributionManagementComponent, RecommendationsComponent, SupplyDashboardComponent],
  template: '<app-supply-dashboard /><app-recommendations /><app-distribution-management />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
