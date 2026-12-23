import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Lease, LeaseRenewRequest, LeaseRequest, LeaseStatus, LeaseTerminateRequest, PageResponse } from '../models/models';

@Injectable({ providedIn: 'root' })
export class LeaseService {
  private readonly baseUrl = `${environment.apiBaseUrl}/leases`;

  constructor(private http: HttpClient) {}

  getAll(params: { search?: string; status?: LeaseStatus | ''; expiringDays?: number | null; page?: number; size?: number; sortBy?: string; sortDir?: string } = {}): Observable<PageResponse<Lease>> {
    let hp = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 10))
      .set('sortBy', params.sortBy ?? 'endDate')
      .set('sortDir', params.sortDir ?? 'asc');
    if (params.search?.trim()) hp = hp.set('search', params.search.trim());
    if (params.status) hp = hp.set('status', params.status);
    if (params.expiringDays) hp = hp.set('expiringDays', String(params.expiringDays));
    return this.http.get<PageResponse<Lease>>(this.baseUrl, { params: hp });
  }

  getById(id: number): Observable<Lease> {
    return this.http.get<Lease>(`${this.baseUrl}/${id}`);
  }

  create(body: LeaseRequest): Observable<Lease> {
    return this.http.post<Lease>(this.baseUrl, body);
  }

  update(id: number, body: LeaseRequest): Observable<Lease> {
    return this.http.put<Lease>(`${this.baseUrl}/${id}`, body);
  }

  renew(id: number, body: LeaseRenewRequest): Observable<Lease> {
    return this.http.post<Lease>(`${this.baseUrl}/${id}/renew`, body);
  }

  terminate(id: number, body: LeaseTerminateRequest): Observable<Lease> {
    return this.http.post<Lease>(`${this.baseUrl}/${id}/terminate`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
