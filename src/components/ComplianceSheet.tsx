import React, { useState } from 'react';
import { BagingRecord, DESTINATIONS, TEAMS, generateWeeks2026, getWeekNumberFromDate } from '../types';
import { CalendarRange, ShieldAlert, Award, ChevronLeft, ChevronRight, BarChart3 } from 'lucide-react';

interface ComplianceSheetProps {
  bagingRecords: BagingRecord[];
}

export default function ComplianceSheet({ bagingRecords }: ComplianceSheetProps) {
  const weeks = generateWeeks2026();
  // We can let user change view window or see all weeks. Showing ~6 weeks at a time with scroll buttons is extremely user-friendly and keeps the screen neat!
  const [startWeekIdx, setStartWeekIdx] = useState(0);
  const visibleWeeksCount = 8;
  const visibleWeeks = weeks.slice(startWeekIdx, startWeekIdx + visibleWeeksCount);

  const handleNextWeeks = () => {
    if (startWeekIdx + visibleWeeksCount < weeks.length) {
      setStartWeekIdx((prev) => prev + 1);
    }
  };

  const handlePrevWeeks = () => {
    if (startWeekIdx > 0) {
      setStartWeekIdx((prev) => prev - 1);
    }
  };

  // Helper to slice and aggregate baging record for a destination in a given week
  const getDestinationWeekStats = (dest: string, weekNum: number) => {
    const weeklyTOs = bagingRecords.filter((b) => {
      if (b.destination !== dest || !b.toNumber) return false;
      return getWeekNumberFromDate(b.tanggal) === weekNum;
    });

    const total = weeklyTOs.length;
    if (total === 0) return { to: 0, percent: '-' };

    const doneCount = weeklyTOs.filter((b) => b.status === 'Done').length;
    const percent = Math.round((doneCount / total) * 100);
    return { to: doneCount, percent: `${percent}%` };
  };

  // Helper to aggregate team stats in a given week
  const getTeamWeekStats = (teamName: string, weekNum: number) => {
    const weeklyTOs = bagingRecords.filter((b) => {
      if (b.team !== teamName || !b.toNumber) return false;
      return getWeekNumberFromDate(b.tanggal) === weekNum;
    });

    const total = weeklyTOs.length;
    if (total === 0) return { to: 0, percent: '-' };

    const doneCount = weeklyTOs.filter((b) => b.status === 'Done').length;
    const percent = Math.round((doneCount / total) * 100);
    return { to: doneCount, percent: `${percent}%` };
  };

  return (
    <div id="compliance_sheet" className="p-1 sm:p-4 md:p-6 bg-slate-50 text-slate-800 space-y-6">
      {/* HEADER */}
      <div className="bg-[#134e3a] text-white p-4 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">
            COMPLIANCE MONITORING HV — CIKBAR DC
          </h1>
          <p className="text-xs text-emerald-100 mt-1 font-mono">
            Target Kepatuhan: 100% &bull; Update Terkini: {new Date().toLocaleDateString('id-ID')} &bull; Periode Juni - Desember 2026
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handlePrevWeeks} 
            disabled={startWeekIdx === 0}
            className="p-1.5 rounded bg-[#1e4620] hover:bg-emerald-800 disabled:opacity-40 transition-opacity text-white"
            title="Minggu Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono px-2 py-1 bg-green-950 rounded border border-green-800 text-emerald-300">
            Minggu Ke {weeks[startWeekIdx]?.weekNum} - {weeks[startWeekIdx + visibleWeeksCount - 1]?.weekNum || weeks[weeks.length-1]?.weekNum}
          </span>
          <button 
            onClick={handleNextWeeks} 
            disabled={startWeekIdx + visibleWeeksCount >= weeks.length}
            className="p-1.5 rounded bg-[#1e4620] hover:bg-emerald-800 disabled:opacity-40 transition-opacity text-white"
            title="Minggu Selanjutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* TABLE 1: COMPLIANCE PER DESTINATION */}
      <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
        <h2 className="text-[#134e3a] text-sm font-bold tracking-wider mb-3 uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2">
          <CalendarRange className="w-4 h-4 text-emerald-600" />
          COMPLIANCE PER DESTINATION — BAGING HV (Juni - Desember 2026)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px] font-sans">
            <thead>
              {/* Top Row: Week Headers */}
              <tr className="bg-[#134e3a] text-white">
                <th className="p-2 border border-slate-300 w-24 sticky left-0 bg-[#134e3a]" rowSpan={2}>REGION</th>
                <th className="p-2 border border-slate-300 w-36 sticky left-[96px] bg-[#134e3a]" rowSpan={2}>DESTINATION</th>
                {visibleWeeks.map((w) => (
                  <th key={w.label} className="p-1 border border-slate-300 text-center" colSpan={2}>
                    <div className="font-bold">{w.label}</div>
                    <div className="text-[9px] font-normal text-emerald-100">{w.range}</div>
                  </th>
                ))}
              </tr>
              {/* Bottom Row: TO & % sub-headers */}
              <tr className="bg-[#183e2f] text-emerald-200">
                {visibleWeeks.map((w) => (
                  <React.Fragment key={w.label + 'sub'}>
                    <th className="p-1 border border-slate-300 text-center font-semibold w-10">TO</th>
                    <th className="p-1 border border-slate-300 text-center font-semibold w-12">%</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {DESTINATIONS.map((d, idx) => (
                <tr 
                  key={d.name} 
                  className={`hover:bg-slate-50 transition-colors ${
                    idx % 2 === 0 ? 'bg-slate-50/50' : 'bg-white'
                  }`}
                >
                  {/* Region */}
                  <td className={`p-2 border border-slate-200 font-semibold sticky left-0 z-10 ${
                    d.region === 'Jatim' ? 'text-blue-700 bg-blue-50/80' : 'text-emerald-700 bg-emerald-50/80'
                  }`}>
                    {d.region}
                  </td>
                  {/* Destination */}
                  <td className="p-2 border border-slate-200 font-bold text-slate-800 sticky left-[96px] bg-white z-10 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">
                    {d.name}
                  </td>
                  {/* Weekly Stats Cell */}
                  {visibleWeeks.map((w) => {
                    const stats = getDestinationWeekStats(d.name, w.weekNum);
                    return (
                      <React.Fragment key={d.name + w.label}>
                        <td className="p-1 border border-slate-200 text-center font-mono font-medium text-slate-600">
                          {stats.to}
                        </td>
                        <td className={`p-1 border border-slate-200 text-center font-mono font-bold ${
                          stats.percent === '100%' ? 'bg-emerald-100 text-emerald-800' :
                          stats.percent === '-' ? 'text-slate-300' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {stats.percent}
                        </td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* TABLE 2: COMPLIANCE PER TEAM */}
      <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
        <h2 className="text-[#1f4e78] text-sm font-bold tracking-wider mb-3 uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2">
          <Award className="w-4 h-4 text-blue-600" />
          COMPLIANCE PER TEAM — BAGING HV (Juni - Desember 2026)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px] font-sans">
            <thead>
              {/* Header row 1 */}
              <tr className="bg-[#1f4e78] text-white">
                <th className="p-2 border border-slate-300 w-24 sticky left-0 bg-[#1f4e78]" rowSpan={2}>TEAM</th>
                <th className="p-2 border border-slate-300 w-36 sticky left-[96px] bg-[#1f4e78]" rowSpan={2}>PIC</th>
                {visibleWeeks.map((w) => (
                  <th key={w.label + 'team'} className="p-1 border border-slate-300 text-center" colSpan={2}>
                    <div className="font-bold">{w.label}</div>
                    <div className="text-[9px] font-normal text-blue-100">{w.range}</div>
                  </th>
                ))}
              </tr>
              {/* Header row 2 */}
              <tr className="bg-[#183a58] text-blue-200">
                {visibleWeeks.map((w) => (
                  <React.Fragment key={w.label + 'team_sub'}>
                    <th className="p-1 border border-slate-300 text-center w-10">TO</th>
                    <th className="p-1 border border-slate-300 text-center w-12">%</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {TEAMS.map((t, idx) => (
                <tr 
                  key={t.id} 
                  className={`hover:bg-slate-50 transition-colors ${
                    idx % 2 === 0 ? 'bg-slate-50/50' : 'bg-white'
                  }`}
                >
                  <td className="p-2 border border-slate-200 font-bold text-[#1f4e78] sticky left-0 bg-white z-10 w-24">
                    {t.id}
                  </td>
                  <td className="p-2 border border-slate-200 font-medium text-slate-700 sticky left-[96px] bg-white z-10 w-36">
                    {t.pic}
                  </td>
                  {visibleWeeks.map((w) => {
                    const stats = getTeamWeekStats(t.id, w.weekNum);
                    return (
                      <React.Fragment key={t.id + w.label}>
                        <td className="p-1 border border-slate-200 text-center font-mono font-medium text-slate-600">
                          {stats.to}
                        </td>
                        <td className={`p-1 border border-slate-200 text-center font-mono font-bold ${
                          stats.percent === '100%' ? 'bg-indigo-50 text-indigo-700' :
                          stats.percent === '-' ? 'text-slate-300' : 'bg-orange-50 text-orange-700'
                        }`}>
                          {stats.percent}
                        </td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 3: VISUAL CHART - COMPLIANCE RATE PER TEAM */}
      <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
        <h2 className="text-slate-800 text-sm font-bold tracking-wider mb-4 uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2">
          <BarChart3 className="w-4 h-4 text-[#134e3a]" />
          CHART — COMPLIANCE % PER TEAM PER WEEK
        </h2>
        
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {TEAMS.map((team, idx) => {
              const teamColors = [
                { bg: 'bg-indigo-500', text: 'text-indigo-700', bgl: 'bg-indigo-50' },
                { bg: 'bg-emerald-500', text: 'text-emerald-700', bgl: 'bg-emerald-50' },
                { bg: 'bg-orange-500', text: 'text-orange-700', bgl: 'bg-orange-50' },
                { bg: 'bg-amber-500', text: 'text-amber-700', bgl: 'bg-amber-50' }
              ][idx];

              return (
                <div key={team.id} className={`${teamColors?.bgl ?? 'bg-slate-50'} rounded-lg p-3 border border-slate-100`}>
                  <h3 className={`font-bold text-xs uppercase ${teamColors?.text}`}>{team.id} ({team.pic})</h3>
                  <div className="mt-2 space-y-1.5">
                    {visibleWeeks.map((week) => {
                      const stats = getTeamWeekStats(team.id, week.weekNum);
                      const rateVal = stats.percent === '-' ? 0 : parseInt(stats.percent);
                      return (
                        <div key={week.label} className="flex items-center gap-2 text-[10px]">
                          <span className="w-9 font-semibold text-slate-500">{week.label}</span>
                          <div className="flex-1 bg-slate-200 h-2 rounded overflow-hidden">
                            <div 
                              className={`${teamColors?.bg ?? 'bg-indigo-500'} h-full rounded transition-all duration-500`}
                              style={{ width: `${rateVal}%` }}
                            ></div>
                          </div>
                          <span className="w-8 text-right font-mono font-bold text-slate-700">
                            {stats.percent}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-500 gap-1">
            <div className="font-semibold text-slate-800">Tips Sinkronisasi Compliance:</div>
            <div>Ubah status pengerjaan TO Anda menjadi <span className="text-emerald-600 font-bold">Done</span> pada sheet <span className="font-semibold">Baging HV</span> untuk meningkatkan persentase compliance.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
