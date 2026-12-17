import type {
  AnalyticsRangeRequest,
  DemographicsResponse,
  DwellResponse,
  EntryExitRequest,
  EntryExitResponse,
  FootfallResponse,
  OccupancyResponse,
  Site,
} from '../types/api';
import { apiClient } from './client';

export async function getSites(): Promise<Site[]> {
  const response = await apiClient.get<Site[]>('/sites');
  return response.data;
}

export async function getSiteById(siteId: string): Promise<Site> {
  const response = await apiClient.get<Site>(`/sites/${encodeURIComponent(siteId)}`);
  return response.data;
}

export async function getFootfall(
  payload: AnalyticsRangeRequest,
): Promise<FootfallResponse> {
  const response = await apiClient.post<FootfallResponse>(
    '/analytics/footfall',
    payload,
  );
  return response.data;
}

export async function getDwell(
  payload: AnalyticsRangeRequest,
): Promise<DwellResponse> {
  const response = await apiClient.post<DwellResponse>(
    '/analytics/dwell',
    payload,
  );
  return response.data;
}

export async function getEntryExit(
  payload: EntryExitRequest,
): Promise<EntryExitResponse> {
  const response = await apiClient.post<EntryExitResponse>(
    '/analytics/entry-exit',
    {
      pageNumber: 1,
      pageSize: 50,
      ...payload,
    },
  );
  return response.data;
}

export async function getOccupancy(
  payload: AnalyticsRangeRequest,
): Promise<OccupancyResponse> {
  const response = await apiClient.post<OccupancyResponse>(
    '/analytics/occupancy',
    payload,
  );
  return response.data;
}

export async function getDemographics(
  payload: AnalyticsRangeRequest,
): Promise<DemographicsResponse> {
  const response = await apiClient.post<DemographicsResponse>(
    '/analytics/demographics',
    payload,
  );
  return response.data;
}
