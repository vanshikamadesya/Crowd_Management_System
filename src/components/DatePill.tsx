import { useRef } from 'react';
import { useI18n } from '../i18n/i18nContext';
import { formatDateLabel } from '../utils/time';
import { useDateFilter } from './dateContext';

/** "Today" pill from the design; opens the native date picker to choose another day. */
export function DatePill() {
  const { selectedDate, setSelectedDate, maxDate, isToday } = useDateFilter();
  const { t, locale } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const label = isToday ? t('date.today') : formatDateLabel(selectedDate, locale);

  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
      input.click();
    }
  };

  return (
    <div className="date-pill-wrap">
      <button
        type="button"
        className="date-pill"
        onClick={openPicker}
        aria-label={t('date.change', { date: label })}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        {label}
      </button>
      <input
        ref={inputRef}
        type="date"
        className="date-pill-input"
        value={selectedDate}
        max={maxDate}
        onChange={(e) => {
          const value = e.target.value;
          if (value) setSelectedDate(value > maxDate ? maxDate : value);
        }}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}
