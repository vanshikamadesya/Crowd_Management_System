import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getEntryExit } from '../api/analytics';
import { renderWithProviders } from '../test/renderWithProviders';
import type { EntryExitRecord, EntryExitResponse } from '../types/api';
import { CrowdEntriesPage } from './CrowdEntriesPage';

vi.mock('../api/analytics', () => ({ getEntryExit: vi.fn() }));
const getEntryExitMock = vi.mocked(getEntryExit);

function record(overrides: Partial<EntryExitRecord> = {}): EntryExitRecord {
  return {
    personId: 'p1',
    personName: 'Alice Johnson',
    gender: 'female',
    zoneId: 'z1',
    zoneName: 'Zone A',
    severity: 'high',
    entryUtc: 1,
    entryLocal: '17/12/2026 11:05:00',
    exitUtc: null,
    exitLocal: null,
    dwellMinutes: null,
    ...overrides,
  };
}

function page(pageNumber: number, records: EntryExitRecord[], totalPages = 6): EntryExitResponse {
  return {
    siteId: 'site-dxb',
    totalRecords: totalPages * 10,
    totalPages,
    pageNumber,
    pageSize: 10,
    records,
  };
}

describe('CrowdEntriesPage', () => {
  beforeEach(() => {
    getEntryExitMock.mockReset();
  });

  it('shows entries in the design format', async () => {
    getEntryExitMock.mockResolvedValue(
      page(1, [
        record(),
        record({
          personId: 'p2',
          personName: 'David Brown',
          gender: 'male',
          entryUtc: 2,
          entryLocal: '17/12/2026 10:50:00',
          exitLocal: '17/12/2026 11:10:00',
          dwellMinutes: 20,
        }),
      ]),
    );

    renderWithProviders(<CrowdEntriesPage />);

    const alice = (await screen.findByText('Alice Johnson')).closest('tr')!;
    expect(within(alice).getByText('Female')).toBeInTheDocument();
    expect(within(alice).getByText('11:05 AM')).toBeInTheDocument();
    expect(within(alice).getAllByText('--')).toHaveLength(2);

    const david = screen.getByText('David Brown').closest('tr')!;
    expect(within(david).getByText('Male')).toBeInTheDocument();
    expect(within(david).getByText('10:50 AM')).toBeInTheDocument();
    expect(within(david).getByText('11:10 AM')).toBeInTheDocument();
    expect(within(david).getByText('00:20')).toBeInTheDocument();

    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Name',
      'Sex',
      'Entry',
      'Exit',
      'Dwell Time',
    ]);
  });

  it("requests the selected site's day in the site's timezone, 10 per page", async () => {
    getEntryExitMock.mockResolvedValue(page(1, [record()]));
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));

    renderWithProviders(<CrowdEntriesPage />);
    await screen.findByText('Alice Johnson');
    vi.useRealTimers();

    expect(getEntryExitMock).toHaveBeenCalledWith({
      siteId: 'site-dxb',
      fromUtc: Date.parse('2026-12-16T20:00:00Z'),
      toUtc: Date.parse('2026-12-17T10:00:00Z'),
      pageSize: 10,
      pageNumber: 1,
    });
  });

  it('paginates', async () => {
    getEntryExitMock.mockImplementation(async ({ pageNumber = 1 }) =>
      page(pageNumber, [record({ personName: `Person on page ${pageNumber}` })]),
    );
    const user = userEvent.setup();
    renderWithProviders(<CrowdEntriesPage />);

    await screen.findByText('Person on page 1');
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: '2' }));
    await screen.findByText('Person on page 2');
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText('Person on page 3');

    await user.click(screen.getByRole('button', { name: '6' }));
    await screen.findByText('Person on page 6');
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('goes back to page 1 when the date changes', async () => {
    getEntryExitMock.mockImplementation(async ({ pageNumber = 1 }) =>
      page(pageNumber, [record({ personName: `Person on page ${pageNumber}` })]),
    );
    const user = userEvent.setup();
    const { rerenderWith } = renderWithProviders(<CrowdEntriesPage />);
    await screen.findByText('Person on page 1');
    await user.click(screen.getByRole('button', { name: '3' }));
    await screen.findByText('Person on page 3');

    // Same component, new date from the date filter.
    rerenderWith(<CrowdEntriesPage />, {
      date: { selectedDate: '2026-12-10', isToday: false },
    });
    await screen.findByText('Person on page 1');
    expect(getEntryExitMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        pageNumber: 1,
        fromUtc: Date.parse('2026-12-09T20:00:00Z'),
        toUtc: Date.parse('2026-12-10T20:00:00Z') - 1,
      }),
    );
    expect(screen.queryByText('Person on page 3')).not.toBeInTheDocument();
  });

  it('shows an empty state and hides pagination when there are no entries', async () => {
    getEntryExitMock.mockResolvedValue(page(1, [], 0));
    renderWithProviders(<CrowdEntriesPage />);

    expect(await screen.findByText('No entries recorded today.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('shows the API error and retries', async () => {
    const error = new AxiosError('boom', 'ERR_BAD_RESPONSE', undefined, {}, {
      status: 500,
      statusText: 'Server Error',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { errorMessage: 'Dataset unavailable' },
    });
    getEntryExitMock.mockRejectedValueOnce(error).mockResolvedValueOnce(page(1, [record()]));
    const user = userEvent.setup();
    renderWithProviders(<CrowdEntriesPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Dataset unavailable');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
  });

  it('shows the table in Arabic', async () => {
    getEntryExitMock.mockResolvedValue(
      page(1, [
        record({
          exitLocal: '17/12/2026 14:10:00',
          dwellMinutes: 20,
        }),
      ]),
    );
    renderWithProviders(<CrowdEntriesPage />, { language: 'ar' });

    const row = (await screen.findByText('Alice Johnson')).closest('tr')!;
    expect(screen.getByRole('heading', { name: 'سجلات الحشود' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'الاسم',
      'الجنس',
      'الدخول',
      'الخروج',
      'مدة البقاء',
    ]);
    expect(within(row).getByText('أنثى')).toBeInTheDocument();
    expect(within(row).getByText('11:05 ص')).toBeInTheDocument();
    expect(within(row).getByText('02:10 م')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'الصفحة التالية' })).toHaveTextContent('‹');
  });
});
