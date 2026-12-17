export interface ApiErrorPayload {
  errorMessage?: string;
  message?: string;
}

export function extractApiErrorMessage(
  data: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (typeof data === 'object' && data !== null) {
    const record = data as Record<string, unknown>;
    if (typeof record.errorMessage === 'string' && record.errorMessage.trim()) {
      return record.errorMessage;
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message;
    }
  }
  return fallback;
}

/* ---------------- Auth ---------------- */
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  email: string;
  name?: string;
  role?: string;
}

export interface LoginResponse {
  token?: string;
  accessToken?: string;
  jwt?: string;
  user?: AuthUser;
  data?: {
    token?: string;
    accessToken?: string;
    user?: AuthUser;
  };
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}

/* ---------------- Sites ---------------- */
export type SecurityLevel = 'high' | 'medium' | 'low';

export interface Zone {
  zoneId: string;
  name: string;
  securityLevel: SecurityLevel;
}

export interface Site {
  siteId: string;
  name: string;
  timezone: string;
  country: string;
  city: string;
  zones: Zone[];
}

/* ---------------- Analytics ---------------- */
export interface AnalyticsRangeRequest {
  siteId: string;
  fromUtc: number;
  toUtc: number;
}

export interface FootfallResponse {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  footfall: number;
}

export interface DwellResponse {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  avgDwellMinutes: number;
  dwellRecords: number;
}

export interface EntryExitRequest {
  siteId?: string;
  fromUtc?: number;
  toUtc?: number;
  pageSize?: number;
  pageNumber?: number;
}

export interface EntryExitRecord {
  personId: string;
  personName: string;
  gender?: string;
  zoneId: string;
  zoneName: string;
  severity: string;
  entryUtc: number;
  entryLocal: string;
  exitUtc: number | null;
  exitLocal: string | null;
  dwellMinutes: number | null;
}

export interface EntryExitResponse {
  siteId: string;
  fromUtc?: number;
  toUtc?: number;
  totalRecords: number;
  totalPages: number;
  pageNumber: number;
  pageSize: number;
  records: EntryExitRecord[];
}

export interface OccupancyBucket {
  utc: number;
  /** Site-local time, formatted "DD/MM/YYYY HH:mm:ss". */
  local: string;
  avg: number;
}

export interface OccupancyResponse {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  timezone: string;
  buckets: OccupancyBucket[];
}

export interface DemographicsBucket {
  utc: number;
  /** Site-local time, formatted "DD/MM/YYYY HH:mm:ss". */
  local: string;
  male: number;
  female: number;
}

export interface DemographicsResponse {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  timezone: string;
  buckets: DemographicsBucket[];
}

/* ---------------- Socket.IO events ---------------- */
export interface GenderCount {
  male: number;
  female: number;
}

/** Payload of the `live_occupancy` event (emitted for every site). */
export interface LiveOccupancyEvent {
  ts: number;
  siteId: string;
  siteOccupancy: number;
  zoneId: string;
  zoneOccupancy: number;
  genderCount: GenderCount;
}

/** Payload of the `alert` event (emitted for every site). */
export interface AlertEvent {
  ts: number;
  eventId: string;
  direction: 'entry' | 'exit' | string;
  personId: string;
  personName: string;
  severity: SecurityLevel | string;
  zoneId: string;
  zoneName: string;
  siteId: string;
  siteName: string;
}
