import { type Routes } from '@angular/router';

import { DistributionManagementComponent } from './distribution-management.component';
import { NotFoundComponent } from './not-found.component';
import { ProductManagementComponent } from './product-management.component';
import { RecommendationsComponent } from './recommendations.component';
import { SupplyDashboardComponent } from './supply-dashboard.component';

export const routes: Routes = [
  { path: 'dashboard', component: SupplyDashboardComponent },
  { path: 'recommendations', component: RecommendationsComponent },
  { path: 'distribution', component: DistributionManagementComponent },
  { path: 'products', component: ProductManagementComponent },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', component: NotFoundComponent },
];
