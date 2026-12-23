export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  message: string;
  fieldErrors?: Record<string, string>;
}

export type UnitStatus = 'VACANT' | 'OCCUPIED' | 'INACTIVE';
export type LeaseStatus = 'UPCOMING' | 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
export type MaintenancePriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type MaintenanceStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED';

export interface Property {
  propertyId: number;
  propertyCode: string;
  propertyName: string;
  propertyType: string;
  address: string;
  city: string;
  managerName: string;
  active: boolean;
  unitCount: number;
}

export interface PropertyRequest {
  propertyCode: string;
  propertyName: string;
  propertyType: string;
  address: string;
  city: string;
  managerName: string;
  active: boolean;
}

export interface RentalUnit {
  unitId: number;
  propertyId: number;
  propertyCode: string;
  propertyName: string;
  propertyActive: boolean;
  unitNumber: string;
  floor: number;
  bedrooms: number;
  monthlyRent: number;
  unitStatus: UnitStatus;
}

export interface RentalUnitRequest {
  propertyId: number;
  unitNumber: string;
  floor: number;
  bedrooms: number;
  monthlyRent: number;
  unitStatus?: UnitStatus;
}

export interface Tenant {
  tenantId: number;
  tenantCode: string;
  fullName: string;
  phone: string;
  email: string;
  currentAddress: string;
}

export interface TenantRequest {
  tenantCode: string;
  fullName: string;
  phone: string;
  email: string;
  currentAddress: string;
}

export interface Lease {
  leaseId: number;
  leaseNumber: string;
  unitId: number;
  unitNumber: string;
  propertyId: number;
  propertyName: string;
  tenantId: number;
  tenantName: string;
  tenantCode: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
  leaseStatus: LeaseStatus;
  daysRemaining: number;
}

export interface LeaseRequest {
  leaseNumber: string;
  unitId: number;
  tenantId: number;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
}

export interface LeaseRenewRequest {
  leaseNumber: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
}

export interface LeaseTerminateRequest {
  terminationDate: string;
}

export interface MaintenanceRequestItem {
  requestId: number;
  unitId: number;
  unitNumber: string;
  propertyId: number;
  propertyName: string;
  tenantId: number;
  tenantName: string;
  requestDate: string;
  issueCategory: string;
  description: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  resolutionNotes: string | null;
  daysOpen: number;
}

export interface MaintenanceRequestCreate {
  unitId: number;
  tenantId: number;
  requestDate: string;
  issueCategory: string;
  description: string;
  priority: MaintenancePriority;
}

export interface MaintenanceStatusUpdate {
  status: MaintenanceStatus;
  resolutionNotes?: string;
}

export interface DashboardSummary {
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  inactiveUnits: number;
  activeLeases: number;
  openMaintenanceRequests: number;
  expiringLeases: Lease[];
  vacantUnitList: RentalUnit[];
  overdueRequests: MaintenanceRequestItem[];
}
