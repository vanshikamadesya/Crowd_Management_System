import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DUBAI_SITE, SFO_SITE } from '../test/renderWithProviders';
import type { Site } from '../types/api';
import { useDateFilter } from './dateContext';
import { DateFilterProvider } from './DateFilterProvider';
import { DatePill } from './DatePill';
import { SiteContext, type SiteContextValue } from './siteContext';

function siteValue(site: Site): SiteContextValue {
  return {
    sites: [site],
    selectedSiteId: site.siteId,
    selectedSite: site,
    setSelectedSiteId: () => {},
    loading: false,
    error: null,
    reloadSites: () => {},
  };
}

function Probe() {
  const { selectedDate, maxDate, isToday, timeZone } = useDateFilter();
  return <output>{`${selectedDate}|${maxDate}|${isToday}|${timeZone}`}</output>;
}

function renderFilter(site: Site) {
  return render(
    <SiteContext.Provider value={siteValue(site)}>
      <DateFilterProvider>
        <DatePill />
        <Probe />
      </DateFilterProvider>
    </SiteContext.Provider>,
  );
}

describe('DateFilterProvider + DatePill', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("defaults to the site's today and labels it Today", () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 00:30 IST on 18 Dec; still 17 Dec in San Francisco.
    vi.setSystemTime(new Date('2026-12-17T19:00:00Z'));
    renderFilter(SFO_SITE);

    expect(screen.getByRole('status')).toHaveTextContent('2026-12-17|2026-12-17|true|America/Los_Angeles');
    expect(screen.getByRole('button', { name: /Today/ })).toHaveTextContent('Today');
  });

  it('opens the native picker and switches to the picked day', async () => {
    const showPicker = vi.fn();
    HTMLInputElement.prototype.showPicker = showPicker;
    const user = userEvent.setup();
    const { container } = renderFilter(DUBAI_SITE);

    await user.click(screen.getByRole('button', { name: /Change date/ }));
    expect(showPicker).toHaveBeenCalled();

    const input = container.querySelector('input[type="date"]') as HTMLInputElement;
    // jsdom has no date-picker UI, so set the value the picker would produce.
    fireEvent.change(input, { target: { value: '2026-12-10' } });
    expect(screen.getByRole('status')).toHaveTextContent(/^2026-12-10\|.*\|false\|/);
    expect(screen.getByRole('button', { name: /Change date/ })).toHaveTextContent('10 Dec 2026');
  });

  it('never selects a day after the site’s today', () => {
    const { container } = renderFilter(DUBAI_SITE);
    const input = container.querySelector('input[type="date"]') as HTMLInputElement;
    const max = input.max;

    fireEvent.change(input, { target: { value: '2099-01-01' } });
    expect(screen.getByRole('status')).toHaveTextContent(`${max}|${max}|true`);
  });
});
