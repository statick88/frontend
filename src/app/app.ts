import { ChangeDetectionStrategy, Component } from '@angular/core';

import { SupplyDashboardComponent } from './supply-dashboard.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SupplyDashboardComponent],
  template: '<app-supply-dashboard />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
