import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDemographics, getDwell, getFootfall, getOccupancy } from '../api/analytics';
import { renderWithProviders } from '../test/renderWithProviders';
import type { AnalyticsRangeRequest } from '../types/api';
import { OverviewPage } from './OverviewPage';

vi.mock('../api/analytics', () => ({
  getFootfall: vi.fn(),
  getDwell: vi.fn(),
  getOccupancy: vi.fn(),
  getDemographics: vi.fn(),
}));

const TODAY_FROM = Date.parse('2026-12-16T20:00:00Z'); // Dubai midnight, 17 Dec

/** Today's request starts at TODAY_FROM; anything earlier is "yesterday". */
const isTodayRequest = (req: AnalyticsRangeRequest) => req.fromUtc >= TODAY_FROM;

function mockApis() {
  vi.mocked(getFootfall).mockImplementation(async (req) => ({
    ...req,
    footfall: isTodayRequest(req) ? 2436 : 2706,
  }));
  vi.mocked(getDwell).mockImplementation(async (req) => ({
    ...req,
    avgDwellMinutes: isTodayRequest(req) ? 8.5 : 8,
    dwellRecords: 10,
  }));
  vi.mocked(getOccupancy).mockImplementation(async (req) => ({
    ...req,
    timezone: 'Asia/Dubai',
    buckets: [
      { utc: 1, local: '17/12/2026 08:00:00', avg: isTodayRequest(req) ? 100 : 90 },
      { utc: 2, local: '17/12/2026 09:00:00', avg: isTodayRequest(req) ? 120.4 : 100 },
    ],
  }));
  vi.mocked(getDemographics).mockImplementation(async (req) => ({
    ...req,
    timezone: 'Asia/Dubai',
    buckets: [{ utc: 1, local: '17/12/2026 08:00:00', male: 55, female: 45 }],
  }));
}

function kpi(title: string) {
  return screen.getByText(title).closest('article')!;
}

describe('OverviewPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z')); // 14:00 in Dubai
    mockApis();
  });

  it('shows KPIs compared with yesterday', async () => {
    renderWithProviders(<OverviewPage />);

    expect(await screen.findByText('2,436')).toBeInTheDocument();
    expect(within(kpi("Today's Footfall")).getByText('10.0% Less than yesterday')).toBeInTheDocument();
    expect(within(kpi('Avg Dwell Time')).getByText('08min 30sec')).toBeInTheDocument();
    expect(within(kpi('Avg Dwell Time')).getByText('6.3% More than yesterday')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("requests today and yesterday in the site's timezone", async () => {
    renderWithProviders(<OverviewPage />);
    await screen.findByText('2,436');

    const now = Date.parse('2026-12-17T10:00:00Z');
    expect(getFootfall).toHaveBeenCalledWith({ siteId: 'site-dxb', fromUtc: TODAY_FROM, toUtc: now });
    expect(getFootfall).toHaveBeenCalledWith({
      siteId: 'site-dxb',
      fromUtc: TODAY_FROM - 86_400_000,
      toUtc: now - 86_400_000,
    });
    vi.useRealTimers();
  });

  it('uses the live socket value for Live Occupancy', async () => {
    renderWithProviders(<OverviewPage />, {
      live: {
        liveBySite: {
          'site-dxb': {
            siteOccupancy: 734,
            genderCount: { male: 400, female: 334 },
            zoneOccupancy: {},
            updatedAt: Date.now(),
          },
        },
      },
    });

    expect(await screen.findByText('734')).toBeInTheDocument();
    // 734 vs yesterday's latest hourly average (100).
    expect(within(kpi('Live Occupancy')).getByText('634.0% More than yesterday')).toBeInTheDocument();
    // Donut uses the live split: 400 / 734 = 54%.
    expect(await screen.findByText('54% Males')).toBeInTheDocument();
    expect(screen.getByText('46% Females')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('falls back to the latest hourly average before the first live event', async () => {
    renderWithProviders(<OverviewPage />);
    const card = kpi('Live Occupancy');
    expect(await within(card).findByText('120')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('ignores live data and relabels KPIs for a past date', async () => {
    renderWithProviders(<OverviewPage />, {
      date: { selectedDate: '2026-12-10', isToday: false },
      live: {
        liveBySite: {
          'site-dxb': {
            siteOccupancy: 734,
            genderCount: { male: 1, female: 1 },
            zoneOccupancy: {},
            updatedAt: Date.now(),
          },
        },
      },
    });

    expect(await screen.findByText('Footfall')).toBeInTheDocument();
    expect(screen.getByText('Occupancy', { selector: '.kpi-card-title' })).toBeInTheDocument();
    expect(screen.queryByText('Live Occupancy')).not.toBeInTheDocument();
    expect(screen.queryByText('734')).not.toBeInTheDocument();
    expect(getOccupancy).toHaveBeenCalledWith({
      siteId: 'site-dxb',
      fromUtc: Date.parse('2026-12-09T20:00:00Z'),
      toUtc: Date.parse('2026-12-10T20:00:00Z') - 1,
    });
    vi.useRealTimers();
  });

  it('shows the API error with a retry', async () => {
    vi.mocked(getFootfall).mockRejectedValue(new Error('Network down'));
    renderWithProviders(<OverviewPage />);

    const alert = await screen.findByText(/Metrics error/);
    expect(alert.closest('[role="alert"]')).toHaveTextContent('Network down');
    vi.useRealTimers();
  });

  it('shows KPIs and charts in Arabic', async () => {
    renderWithProviders(<OverviewPage />, { language: 'ar' });

    expect(await screen.findByText('2,436')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'نظرة عامة' })).toBeInTheDocument();
    expect(within(kpi('عدد الزوار اليوم')).getByText('10.0% أقل من الأمس')).toBeInTheDocument();
    expect(within(kpi('متوسط مدة البقاء')).getByText('08 د 30 ث')).toBeInTheDocument();
    expect(screen.getByText('الإشغال المباشر')).toBeInTheDocument();
    expect(await screen.findByText('الإشغال العام')).toBeInTheDocument();
    expect(screen.getByText('55% ذكور')).toBeInTheDocument();
    expect(screen.getByText('45% إناث')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('translates fallback error messages when the language changes', async () => {
    vi.mocked(getFootfall).mockRejectedValue({});
    const { rerenderWith } = renderWithProviders(<OverviewPage />);
    expect((await screen.findAllByText('Failed to load overview metrics.')).length).toBeGreaterThan(0);

    rerenderWith(<OverviewPage />, { language: 'ar' });
    expect(screen.getAllByText('تعذّر تحميل مؤشرات النظرة العامة.').length).toBeGreaterThan(0);
    // No refetch just because the language changed.
    expect(getFootfall).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
