import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Lease, MaintenanceRequestItem, PageResponse, Tenant, TenantRequest } from '../models/models';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly baseUrl = `${environment.apiBaseUrl}/tenants`;

  constructor(private http: HttpClient) {}

  getAll(params: { search?: string; page?: number; size?: number; sortBy?: string; sortDir?: string } = {}): Observable<PageResponse<Tenant>> {
    let hp = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 10))
      .set('sortBy', params.sortBy ?? 'fullName')
      .set('sortDir', params.sortDir ?? 'asc');
    if (params.search?.trim()) hp = hp.set('search', params.search.trim());
    return this.http.get<PageResponse<Tenant>>(this.baseUrl, { params: hp });
  }

  getById(id: number): Observable<Tenant> {
    return this.http.get<Tenant>(`${this.baseUrl}/${id}`);
  }

  getLeases(id: number): Observable<Lease[]> {
    return this.http.get<Lease[]>(`${this.baseUrl}/${id}/leases`);
  }

  getRequests(id: number): Observable<MaintenanceRequestItem[]> {
    return this.http.get<MaintenanceRequestItem[]>(`${this.baseUrl}/${id}/maintenance-requests`);
  }

  create(body: TenantRequest): Observable<Tenant> {
    return this.http.post<Tenant>(this.baseUrl, body);
  }

  update(id: number, body: TenantRequest): Observable<Tenant> {
    return this.http.put<Tenant>(`${this.baseUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
