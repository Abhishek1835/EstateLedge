import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Lease, MaintenanceRequestItem, PageResponse, RentalUnit, RentalUnitRequest, UnitStatus } from '../models/models';

@Injectable({ providedIn: 'root' })
export class UnitService {
  private readonly baseUrl = `${environment.apiBaseUrl}/units`;

  constructor(private http: HttpClient) {}

  getAll(params: { search?: string; propertyId?: number | null; status?: UnitStatus | ''; page?: number; size?: number; sortBy?: string; sortDir?: string } = {}): Observable<PageResponse<RentalUnit>> {
    let hp = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 10))
      .set('sortBy', params.sortBy ?? 'unitNumber')
      .set('sortDir', params.sortDir ?? 'asc');
    if (params.search?.trim()) hp = hp.set('search', params.search.trim());
    if (params.propertyId) hp = hp.set('propertyId', String(params.propertyId));
    if (params.status) hp = hp.set('status', params.status);
    return this.http.get<PageResponse<RentalUnit>>(this.baseUrl, { params: hp });
  }

  getById(id: number): Observable<RentalUnit> {
    return this.http.get<RentalUnit>(`${this.baseUrl}/${id}`);
  }

  getLeases(id: number): Observable<Lease[]> {
    return this.http.get<Lease[]>(`${this.baseUrl}/${id}/leases`);
  }

  getRequests(id: number): Observable<MaintenanceRequestItem[]> {
    return this.http.get<MaintenanceRequestItem[]>(`${this.baseUrl}/${id}/maintenance-requests`);
  }

  create(body: RentalUnitRequest): Observable<RentalUnit> {
    return this.http.post<RentalUnit>(this.baseUrl, body);
  }

  update(id: number, body: RentalUnitRequest): Observable<RentalUnit> {
    return this.http.put<RentalUnit>(`${this.baseUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
