import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';

export interface RecommendationRequestItem {
  readonly productId: string;
  readonly locationId: string;
  readonly currentStock: number;
  readonly demandWindow: number;
  readonly leadTimeDays: number;
}

export interface RecommendationRequest {
  readonly referenceDate: string;
  readonly items: readonly RecommendationRequestItem[];
}

export interface Recommendation {
  readonly productId: string;
  readonly locationId: string;
  readonly action: 'REVIEW';
  readonly explanation: string;
}

export interface RecommendationResponse {
  readonly recommendations: readonly Recommendation[];
}

@Injectable({ providedIn: 'root' })
export class RecommendationsApiService {
  private readonly http = inject(HttpClient);
  private readonly recommendationsUrl = '/api/recommendations';

  recommend(request: RecommendationRequest): Observable<RecommendationResponse> {
    return this.http
      .post<unknown>(this.recommendationsUrl, request)
      .pipe(map(parseRecommendationResponse));
  }
}

function parseRecommendationResponse(value: unknown): RecommendationResponse {
  if (!isRecord(value) || !Array.isArray(value['recommendations'])) {
    throw new Error('The recommendation response does not match the approved contract.');
  }

  return { recommendations: value['recommendations'].map(parseRecommendation) };
}

function parseRecommendation(value: unknown): Recommendation {
  if (
    !isRecord(value) ||
    typeof value['productId'] !== 'string' ||
    typeof value['locationId'] !== 'string' ||
    value['action'] !== 'REVIEW' ||
    typeof value['explanation'] !== 'string'
  ) {
    throw new Error('The recommendation response does not match the approved contract.');
  }

  return {
    productId: value['productId'],
    locationId: value['locationId'],
    action: value['action'],
    explanation: value['explanation'],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
