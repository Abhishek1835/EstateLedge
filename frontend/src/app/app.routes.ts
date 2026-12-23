import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { LoginComponent } from './pages/login.component';
import { DashboardComponent } from './pages/dashboard.component';
import { PropertyListComponent } from './pages/properties/property-list.component';
import { PropertyFormComponent } from './pages/properties/property-form.component';
import { PropertyDetailComponent } from './pages/properties/property-detail.component';
import { UnitListComponent } from './pages/units/unit-list.component';
import { UnitFormComponent } from './pages/units/unit-form.component';
import { UnitDetailComponent } from './pages/units/unit-detail.component';
import { TenantListComponent } from './pages/tenants/tenant-list.component';
import { TenantFormComponent } from './pages/tenants/tenant-form.component';
import { TenantDetailComponent } from './pages/tenants/tenant-detail.component';
import { LeaseListComponent } from './pages/leases/lease-list.component';
import { LeaseFormComponent } from './pages/leases/lease-form.component';
import { LeaseDetailComponent } from './pages/leases/lease-detail.component';
import { MaintenanceListComponent } from './pages/maintenance/maintenance-list.component';
import { MaintenanceFormComponent } from './pages/maintenance/maintenance-form.component';
import { MaintenanceDetailComponent } from './pages/maintenance/maintenance-detail.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },

  { path: '', component: DashboardComponent, canActivate: [authGuard] },

  { path: 'properties', component: PropertyListComponent, canActivate: [authGuard] },
  { path: 'properties/new', component: PropertyFormComponent, canActivate: [authGuard] },
  { path: 'properties/:id/edit', component: PropertyFormComponent, canActivate: [authGuard] },
  { path: 'properties/:id', component: PropertyDetailComponent, canActivate: [authGuard] },

  { path: 'units', component: UnitListComponent, canActivate: [authGuard] },
  { path: 'units/new', component: UnitFormComponent, canActivate: [authGuard] },
  { path: 'units/:id/edit', component: UnitFormComponent, canActivate: [authGuard] },
  { path: 'units/:id', component: UnitDetailComponent, canActivate: [authGuard] },

  { path: 'tenants', component: TenantListComponent, canActivate: [authGuard] },
  { path: 'tenants/new', component: TenantFormComponent, canActivate: [authGuard] },
  { path: 'tenants/:id/edit', component: TenantFormComponent, canActivate: [authGuard] },
  { path: 'tenants/:id', component: TenantDetailComponent, canActivate: [authGuard] },

  { path: 'leases', component: LeaseListComponent, canActivate: [authGuard] },
  { path: 'leases/new', component: LeaseFormComponent, canActivate: [authGuard] },
  { path: 'leases/:id/edit', component: LeaseFormComponent, canActivate: [authGuard] },
  { path: 'leases/:id', component: LeaseDetailComponent, canActivate: [authGuard] },

  { path: 'maintenance', component: MaintenanceListComponent, canActivate: [authGuard] },
  { path: 'maintenance/new', component: MaintenanceFormComponent, canActivate: [authGuard] },
  { path: 'maintenance/:id', component: MaintenanceDetailComponent, canActivate: [authGuard] },

  { path: '**', redirectTo: '' }
];
