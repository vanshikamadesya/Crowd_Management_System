import { useMemo, useState, type ReactNode } from 'react';
import { todayDateValue } from '../utils/time';
import { DateFilterContext } from './dateContext';
import { useSites } from './siteContext';

export function DateFilterProvider({ children }: { children: ReactNode }) {
  const { selectedSite } = useSites();
  const timeZone = selectedSite?.timezone;
  const [pickedDate, setSelectedDate] = useState<string | null>(null);

  // "Today" is the selected site's today; a pick later than that is clamped.
  const maxDate = todayDateValue(timeZone);
  const selectedDate = pickedDate && pickedDate < maxDate ? pickedDate : maxDate;
  const isToday = selectedDate === maxDate;

  const value = useMemo(
    () => ({ selectedDate, setSelectedDate, maxDate, isToday, timeZone }),
    [selectedDate, maxDate, isToday, timeZone],
  );

  return <DateFilterContext.Provider value={value}>{children}</DateFilterContext.Provider>;
}
