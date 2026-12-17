import { createContext, useContext } from 'react';

export interface DateFilterValue {
  /** Selected day as "YYYY-MM-DD" in the selected site's timezone. */
  selectedDate: string;
  setSelectedDate: (value: string) => void;
  /** Latest selectable day (today). */
  maxDate: string;
  isToday: boolean;
  /** Selected site's IANA timezone, used to turn the day into a UTC range. */
  timeZone: string | undefined;
}

export const DateFilterContext = createContext<DateFilterValue | null>(null);

export function useDateFilter(): DateFilterValue {
  const ctx = useContext(DateFilterContext);
  if (!ctx) {
    throw new Error('useDateFilter must be used within a DateFilterProvider');
  }
  return ctx;
}
