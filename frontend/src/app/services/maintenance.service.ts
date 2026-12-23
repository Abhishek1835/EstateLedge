import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { MaintenancePriority, MaintenanceRequestCreate, MaintenanceRequestItem, MaintenanceStatus, MaintenanceStatusUpdate, PageResponse } from '../models/models';

@Injectable({ providedIn: 'root' })
export class MaintenanceService {
  private readonly baseUrl = `${environment.apiBaseUrl}/maintenance-requests`;

  constructor(private http: HttpClient) {}

  getAll(params: { search?: string; status?: MaintenanceStatus | ''; priority?: MaintenancePriority | ''; page?: number; size?: number; sortBy?: string; sortDir?: string } = {}): Observable<PageResponse<MaintenanceRequestItem>> {
    let hp = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 10))
      .set('sortBy', params.sortBy ?? 'requestDate')
      .set('sortDir', params.sortDir ?? 'desc');
    if (params.search?.trim()) hp = hp.set('search', params.search.trim());
    if (params.status) hp = hp.set('status', params.status);
    if (params.priority) hp = hp.set('priority', params.priority);
    return this.http.get<PageResponse<MaintenanceRequestItem>>(this.baseUrl, { params: hp });
  }

  getById(id: number): Observable<MaintenanceRequestItem> {
    return this.http.get<MaintenanceRequestItem>(`${this.baseUrl}/${id}`);
  }

  create(body: MaintenanceRequestCreate): Observable<MaintenanceRequestItem> {
    return this.http.post<MaintenanceRequestItem>(this.baseUrl, body);
  }

  updateStatus(id: number, body: MaintenanceStatusUpdate): Observable<MaintenanceRequestItem> {
    return this.http.put<MaintenanceRequestItem>(`${this.baseUrl}/${id}/status`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
