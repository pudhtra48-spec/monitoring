export type TeamType = 'TEAM A' | 'TEAM B' | 'TEAM C' | 'TEAM D';

export interface TeamConfig {
  id: TeamType;
  pic: string;
}

export type StatusType = 'Pending' | 'On Progress' | 'Done';

export interface ReceiveRecord {
  id: string;
  tanggal: string; // YYYY-MM-DD
  rtNumber: string;
  qtyParcel: number;
  team: TeamType;
  pic: string;
}

export interface BagingRecord {
  id: string;
  tanggal: string; // YYYY-MM-DD
  waktu: string;   // HH:mm:ss
  toNumber: string;
  qtyParcel: number;
  destination: string;
  team: TeamType;
  pic: string;
  projectIbox: string; // 'Yes' | 'No' | ''
  status: StatusType;
}

export interface DestinationConfig {
  name: string;
  region: 'Jatim' | 'Inner Jabo' | 'Luar Jabo' | 'Lainnya';
}

export interface WeekConfig {
  weekNum: number; // e.g. 23 for WK23
  label: string;   // WK23
  range: string;   // 01/06-07/06
}

// Initial configured list of Teams and destinations based on screen screenshots
export const TEAMS: TeamConfig[] = [
  { id: 'TEAM A', pic: 'Didi' },
  { id: 'TEAM B', pic: 'Subur' },
  { id: 'TEAM C', pic: 'Bagas' },
  { id: 'TEAM D', pic: 'Galang' },
];

export const DESTINATIONS: DestinationConfig[] = [
  { name: 'Malang DC', region: 'Jatim' },
  { name: 'Benowo DC', region: 'Jatim' },
  { name: 'Jember DC', region: 'Jatim' },
  { name: 'Rungkut DC', region: 'Jatim' },
  { name: 'Ngawi DC', region: 'Jatim' },
  { name: 'Virtual Rungkut DC', region: 'Jatim' },
  { name: 'Ngawi 2 DC', region: 'Jatim' },
  { name: 'Kediri DC', region: 'Jatim' },
  { name: 'Surabaya DC', region: 'Inner Jabo' }, // Styled as Inner Jabo in spreadsheet
  { name: 'Sunter DC', region: 'Inner Jabo' },
  { name: 'Cakung DC', region: 'Inner Jabo' },
  { name: 'Cakung 2 DC', region: 'Inner Jabo' },
  { name: 'Depok DC', region: 'Inner Jabo' },
  { name: 'Tapos DC', region: 'Inner Jabo' },
  { name: 'Bekasi DC', region: 'Inner Jabo' },
  { name: 'Kosambi DC', region: 'Inner Jabo' },
  { name: 'Kosambi 2 DC', region: 'Inner Jabo' },
];

// Helper to generate weeks (e.g. WK23 to WK53 for year 2026)
export function generateWeeks2026(): WeekConfig[] {
  const weeks: WeekConfig[] = [];
  // Standard list from screenshots
  const manualWeeks: { weekNum: number; range: string }[] = [
    { weekNum: 23, range: '01/06-07/06' },
    { weekNum: 24, range: '08/06-14/06' },
    { weekNum: 25, range: '15/06-21/06' },
    { weekNum: 26, range: '22/06-28/06' },
    { weekNum: 27, range: '29/06-05/07' },
    { weekNum: 28, range: '06/07-12/07' },
    { weekNum: 29, range: '13/07-19/07' },
    { weekNum: 30, range: '20/07-26/07' },
    { weekNum: 31, range: '27/07-02/08' },
    { weekNum: 32, range: '03/08-09/08' },
    { weekNum: 33, range: '10/08-16/08' },
    { weekNum: 34, range: '17/08-23/08' },
    { weekNum: 35, range: '24/08-30/08' },
    { weekNum: 36, range: '31/08-06/09' },
    { weekNum: 37, range: '07/09-13/09' },
  ];

  // Fill manual ones
  for (const mw of manualWeeks) {
    weeks.push({
      weekNum: mw.weekNum,
      label: `WK${mw.weekNum}`,
      range: mw.range,
    });
  }

  // Generate the rest up to WK53 to make it fully production-ready
  let startMonth = 8; // September onwards is month 8 (0-indexed)
  let currentWeek = 38;
  
  // Quick list of dates for WK38-WK53
  const extraWeeks: { weekNum: number; range: string }[] = [
    { weekNum: 38, range: '14/09-20/09' },
    { weekNum: 39, range: '21/09-27/09' },
    { weekNum: 40, range: '28/09-04/10' },
    { weekNum: 41, range: '05/10-11/10' },
    { weekNum: 42, range: '12/10-18/10' },
    { weekNum: 43, range: '19/10-25/10' },
    { weekNum: 44, range: '26/10-01/11' },
    { weekNum: 45, range: '02/11-08/11' },
    { weekNum: 46, range: '09/11-15/11' },
    { weekNum: 47, range: '16/11-22/11' },
    { weekNum: 48, range: '23/11-29/11' },
    { weekNum: 49, range: '30/11-06/12' },
    { weekNum: 50, range: '07/12-13/12' },
    { weekNum: 51, range: '14/12-20/12' },
    { weekNum: 52, range: '21/12-27/12' },
    { weekNum: 53, range: '28/12-03/01' },
  ];

  for (const ew of extraWeeks) {
    weeks.push({
      weekNum: ew.weekNum,
      label: `WK${ew.weekNum}`,
      range: ew.range,
    });
  }

  return weeks;
}

// Helper to determine week number from date string YYYY-MM-DD
export function getWeekNumberFromDate(dateStr: string): number {
  if (!dateStr) return 23;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 23;
  
  // Let's do a mapping based on year 2026 week limits
  // WK23 starts from 2026-06-01
  const startOfWK23 = new Date('2026-06-01T00:00:00');
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffDays = Math.floor((date.getTime() - startOfWK23.getTime()) / msPerDay);
  
  if (diffDays < 0) return 23; // fallback to WK23
  
  const weekDiff = Math.floor(diffDays / 7);
  const calculatedWeek = 23 + weekDiff;
  
  return calculatedWeek > 53 ? 53 : calculatedWeek;
}
