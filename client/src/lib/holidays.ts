export interface Holiday {
  date: string;
  name: string;
  type: 'regular' | 'special';
}

export const philippineHolidays2025: Holiday[] = [
  { date: '2025-01-01', name: 'New Year\'s Day', type: 'regular' },
  { date: '2025-01-29', name: 'Chinese New Year', type: 'special' },
  { date: '2025-04-01', name: 'Eid\'l Fitr', type: 'regular' },
  { date: '2025-04-09', name: 'Araw ng Kagitingan', type: 'regular' },
  { date: '2025-04-17', name: 'Maundy Thursday', type: 'regular' },
  { date: '2025-04-18', name: 'Good Friday', type: 'regular' },
  { date: '2025-04-19', name: 'Black Saturday', type: 'special' },
  { date: '2025-05-01', name: 'Labor Day', type: 'regular' },
  { date: '2025-05-12', name: 'National Elections', type: 'special' },
  { date: '2025-06-06', name: 'Eidul Adha', type: 'regular' },
  { date: '2025-06-12', name: 'Independence Day', type: 'regular' },
  { date: '2025-07-27', name: 'Special Holiday', type: 'special' },
  { date: '2025-08-21', name: 'Ninoy Aquino Day', type: 'special' },
  { date: '2025-08-25', name: 'National Heroes Day', type: 'regular' },
  { date: '2025-10-31', name: 'All Saints\' Day Eve', type: 'special' },
  { date: '2025-11-01', name: 'All Saints\' Day', type: 'special' },
  { date: '2025-11-30', name: 'Bonifacio Day', type: 'regular' },
  { date: '2025-12-08', name: 'Immaculate Conception', type: 'special' },
  { date: '2025-12-24', name: 'Christmas Eve', type: 'special' },
  { date: '2025-12-25', name: 'Christmas Day', type: 'regular' },
  { date: '2025-12-30', name: 'Rizal Day', type: 'regular' },
  { date: '2025-12-31', name: 'New Year\'s Eve', type: 'special' },
];

export const philippineHolidays2026: Holiday[] = [
  { date: '2026-01-01', name: 'New Year\'s Day', type: 'regular' },
  { date: '2026-02-17', name: 'Chinese New Year', type: 'special' },
  { date: '2026-04-02', name: 'Maundy Thursday', type: 'regular' },
  { date: '2026-04-03', name: 'Good Friday', type: 'regular' },
  { date: '2026-04-04', name: 'Black Saturday', type: 'special' },
  { date: '2026-04-09', name: 'Araw ng Kagitingan', type: 'regular' },
  { date: '2026-05-01', name: 'Labor Day', type: 'regular' },
  { date: '2026-06-12', name: 'Independence Day', type: 'regular' },
  { date: '2026-08-21', name: 'Ninoy Aquino Day', type: 'special' },
  { date: '2026-08-31', name: 'National Heroes Day', type: 'regular' },
  { date: '2026-11-01', name: 'All Saints\' Day', type: 'special' },
  { date: '2026-11-02', name: 'All Souls\' Day', type: 'special' },
  { date: '2026-11-30', name: 'Bonifacio Day', type: 'regular' },
  { date: '2026-12-08', name: 'Immaculate Conception', type: 'special' },
  { date: '2026-12-24', name: 'Christmas Eve', type: 'special' },
  { date: '2026-12-25', name: 'Christmas Day', type: 'regular' },
  { date: '2026-12-30', name: 'Rizal Day', type: 'regular' },
  { date: '2026-12-31', name: 'New Year\'s Eve', type: 'special' },
];

const allHolidays = [...philippineHolidays2025, ...philippineHolidays2026];

export function getHoliday(date: Date): Holiday | undefined {
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return allHolidays.find(h => h.date === dateStr);
}

export function isHoliday(date: Date): boolean {
  return !!getHoliday(date);
}

export function isRegularHoliday(date: Date): boolean {
  const holiday = getHoliday(date);
  return holiday?.type === 'regular';
}

export function isSpecialHoliday(date: Date): boolean {
  const holiday = getHoliday(date);
  return holiday?.type === 'special';
}
