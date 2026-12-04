import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';

export const distributionStatuses = ['pending', 'in_transit', 'delivered'] as const;
export type DistributionStatus = (typeof distributionStatuses)[number];

export interface Distribution {
  readonly id: string;
  readonly orderId: string;
  readonly status: DistributionStatus;
}

@Injectable({ providedIn: 'root' })
export class DistributionApiService {
  private readonly http = inject(HttpClient);
  private readonly distributionsUrl = '/api/distributions';

  create(orderId: string): Observable<Distribution> {
    return this.http
      .post<unknown>(this.distributionsUrl, { orderId })
      .pipe(map(parseDistribution));
  }

  list(): Observable<readonly Distribution[]> {
    return this.http
      .get<unknown>(this.distributionsUrl)
      .pipe(map(parseDistributionList));
  }

  get(id: string): Observable<Distribution> {
    return this.http
      .get<unknown>(`${this.distributionsUrl}/${id}`)
      .pipe(map(parseDistribution));
  }

  updateStatus(id: string, status: DistributionStatus): Observable<Distribution> {
    return this.http
      .patch<unknown>(`${this.distributionsUrl}/${id}`, { status })
      .pipe(map(parseDistribution));
  }
}

function parseDistribution(value: unknown): Distribution {
  if (
    !isRecord(value) ||
    typeof value['id'] !== 'string' ||
    typeof value['orderId'] !== 'string' ||
    !isDistributionStatus(value['status'])
  ) {
    throw new Error('The distribution response does not match the approved contract.');
  }

  return { id: value['id'], orderId: value['orderId'], status: value['status'] };
}

function parseDistributionList(value: unknown): readonly Distribution[] {
  if (!isRecord(value) || !Array.isArray(value['distributions'])) {
    throw new Error('The distribution list response does not match the approved contract.');
  }

  return value['distributions'].map(parseDistribution);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDistributionStatus(value: unknown): value is DistributionStatus {
  return typeof value === 'string' && (distributionStatuses as readonly string[]).includes(value);
}
