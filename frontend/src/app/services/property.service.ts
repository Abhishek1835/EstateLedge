import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PageResponse, Property, PropertyRequest, RentalUnit } from '../models/models';

@Injectable({ providedIn: 'root' })
export class PropertyService {
  private readonly baseUrl = `${environment.apiBaseUrl}/properties`;

  constructor(private http: HttpClient) {}

  getAll(params: { search?: string; active?: boolean | null; city?: string; page?: number; size?: number; sortBy?: string; sortDir?: string } = {}): Observable<PageResponse<Property>> {
    let hp = new HttpParams()
      .set('page', String(params.page ?? 0))
      .set('size', String(params.size ?? 10))
      .set('sortBy', params.sortBy ?? 'propertyName')
      .set('sortDir', params.sortDir ?? 'asc');
    if (params.search?.trim()) hp = hp.set('search', params.search.trim());
    if (params.city?.trim()) hp = hp.set('city', params.city.trim());
    if (params.active !== null && params.active !== undefined) hp = hp.set('active', String(params.active));
    return this.http.get<PageResponse<Property>>(this.baseUrl, { params: hp });
  }

  getById(id: number): Observable<Property> {
    return this.http.get<Property>(`${this.baseUrl}/${id}`);
  }

  getUnits(id: number): Observable<RentalUnit[]> {
    return this.http.get<RentalUnit[]>(`${this.baseUrl}/${id}/units`);
  }

  create(body: PropertyRequest): Observable<Property> {
    return this.http.post<Property>(this.baseUrl, body);
  }

  update(id: number, body: PropertyRequest): Observable<Property> {
    return this.http.put<Property>(`${this.baseUrl}/${id}`, body);
  }

  deleteOrDeactivate(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
