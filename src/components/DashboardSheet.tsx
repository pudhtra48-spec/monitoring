import React from 'react';
import { ReceiveRecord, BagingRecord, TEAMS, DESTINATIONS, TeamType } from '../types';
import { ClipboardCheck, PackageCheck, Layers, Users, TrendingUp } from 'lucide-react';

interface DashboardSheetProps {
  receiveRecords: ReceiveRecord[];
  bagingRecords: BagingRecord[];
}

export default function DashboardSheet({ receiveRecords, bagingRecords }: DashboardSheetProps) {
  // --- RECEIVE HV CALCULATIONS ---
  const totalRT = receiveRecords.length;
  const totalReceiveParcels = receiveRecords.reduce((sum, r) => sum + (r.qtyParcel || 0), 0);
  
  const receiveTeamSum = (team: TeamType) => {
    return receiveRecords
      .filter((r) => r.team === team)
      .reduce((sum, r) => sum + (r.qtyParcel || 0), 0);
  };

  // --- BAGING HV CALCULATIONS ---
  const validBaging = bagingRecords.filter((b) => b.toNumber && b.toNumber.trim() !== '');
  const totalTO = validBaging.length;
  const totalBagingParcels = validBaging.reduce((sum, b) => sum + (b.qtyParcel || 0), 0);
  
  const bagingStatusCount = (status: 'Done' | 'On Progress' | 'Pending') => {
    return validBaging.filter((b) => b.status === status).length;
  };

  const doneCount = bagingStatusCount('Done');
  const onProgressCount = bagingStatusCount('On Progress');
  const pendingCount = bagingStatusCount('Pending');
  const percentDone = totalTO > 0 ? Math.round((doneCount / totalTO) * 100) : 0;

  // --- REKAP PER TEAM CALCULATIONS ---
  const teamRekap = TEAMS.map((t) => {
    const teamBaging = validBaging.filter((b) => b.team === t.id);
    const teamTotalTO = teamBaging.length;
    const teamTotalParcels = teamBaging.reduce((sum, b) => sum + (b.qtyParcel || 0), 0);
    const teamDone = teamBaging.filter((b) => b.status === 'Done').length;
    const teamOnProgress = teamBaging.filter((b) => b.status === 'On Progress').length;
    const teamPending = teamBaging.filter((b) => b.status === 'Pending').length;
    const teamPercent = teamTotalTO > 0 ? ((teamDone / teamTotalTO) * 100).toFixed(1) : '0.0';

    return {
      name: t.id,
      pic: t.pic,
      totalTO: teamTotalTO,
      totalParcel: teamTotalParcels,
      done: teamDone,
      onProgress: teamOnProgress,
      pending: teamPending,
      percent: teamPercent,
    };
  });

  const aggregateTeamTotals = {
    totalTO: teamRekap.reduce((sum, t) => sum + t.totalTO, 0),
    totalParcel: teamRekap.reduce((sum, t) => sum + t.totalParcel, 0),
    done: teamRekap.reduce((sum, t) => sum + t.done, 0),
    onProgress: teamRekap.reduce((sum, t) => sum + t.onProgress, 0),
    pending: teamRekap.reduce((sum, t) => sum + t.pending, 0),
    percent: totalTO > 0 ? ((doneCount / totalTO) * 100).toFixed(1) : '0.0',
  };

  // --- REKAP PER DESTINATION CALCULATIONS ---
  const destinationRekap = DESTINATIONS.map((d) => {
    const destBaging = validBaging.filter((b) => b.destination === d.name);
    const destTotalTO = destBaging.length;
    const destTotalParcels = destBaging.reduce((sum, b) => sum + (b.qtyParcel || 0), 0);
    const destDone = destBaging.filter((b) => b.status === 'Done').length;
    const destPending = destBaging.filter((b) => b.status === 'Pending' || b.status === 'On Progress').length;
    const destPercent = destTotalTO > 0 ? ((destDone / destTotalTO) * 100).toFixed(1) : '0.0';

    return {
      name: d.name,
      totalTO: destTotalTO,
      totalParcel: destTotalParcels,
      done: destDone,
      pending: destPending,
      percent: destPercent,
    };
  });

  return (
    <div id="dashboard_sheet" className="p-1 sm:p-4 md:p-6 bg-slate-50 text-slate-800 space-y-6">
      {/* SHEET HEADER BANNER */}
      <div className="bg-[#1e4620] text-white p-4 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight font-sans">
            DASHBOARD MONITORING HV — CIKBAR DC
          </h1>
          <p className="text-xs text-green-100 mt-1 font-mono">
            Sistem Sinkronisasi Otomatis High-Value &bull; Cikarang Barat DC
          </p>
        </div>
        <div className="bg-green-900/60 px-3 py-1.5 rounded text-xs font-mono border border-green-700">
          Last Sync: {new Date().toLocaleString('id-ID')}
        </div>
      </div>

      {/* SECTION 1: RECEIVE HV - RINGKASAN */}
      <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
        <h2 className="text-amber-800 text-sm font-bold tracking-wider mb-3 uppercase flex items-center gap-1.5">
          <ClipboardCheck className="w-4 h-4 text-amber-600" />
          RECEIVE HV — RINGKASAN
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {/* Card Total RT */}
          <div className="bg-[#1f4e78] text-white p-3 rounded-md text-center transition hover:shadow-md">
            <span className="block text-xs font-semibold opacity-90 uppercase">Total RT</span>
            <span className="block text-2xl md:text-3xl font-extrabold my-1 font-mono">{totalRT}</span>
            <span className="text-[10px] text-blue-100">Kedatangan</span>
          </div>
          {/* Card Total Parcel */}
          <div className="bg-[#1f4e78]/90 text-white p-3 rounded-md text-center transition hover:shadow-md">
            <span className="block text-xs font-semibold opacity-90 uppercase">Total Parcel</span>
            <span className="block text-2xl md:text-3xl font-extrabold my-1 font-mono">{totalReceiveParcels}</span>
            <span className="text-[10px] text-blue-100">Koli</span>
          </div>
          {/* Team A */}
          <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-md text-center">
            <span className="block text-xs font-bold text-indigo-700 uppercase">Team A (Didi)</span>
            <span className="block text-xl md:text-2xl font-bold mt-1 text-slate-800 font-mono">
              {receiveTeamSum('TEAM A')}
            </span>
            <span className="text-[9px] text-indigo-500">Parcels</span>
          </div>
          {/* Team B */}
          <div className="bg-green-50 border border-green-100 p-3 rounded-md text-center">
            <span className="block text-xs font-bold text-green-700 uppercase">Team B (Subur)</span>
            <span className="block text-xl md:text-2xl font-bold mt-1 text-slate-800 font-mono">
              {receiveTeamSum('TEAM B')}
            </span>
            <span className="text-[9px] text-green-500">Parcels</span>
          </div>
          {/* Team C */}
          <div className="bg-orange-50 border border-orange-100 p-3 rounded-md text-center">
            <span className="block text-xs font-bold text-orange-700 uppercase">Team C (Bagas)</span>
            <span className="block text-xl md:text-2xl font-bold mt-1 text-slate-800 font-mono">
              {receiveTeamSum('TEAM C')}
            </span>
            <span className="text-[9px] text-orange-500">Parcels</span>
          </div>
          {/* Team D */}
          <div className="bg-amber-50 border border-amber-100 p-3 rounded-md text-center">
            <span className="block text-xs font-bold text-amber-700 uppercase font-sans">Team D (Galang)</span>
            <span className="block text-xl md:text-2xl font-bold mt-1 text-slate-800 font-mono">
              {receiveTeamSum('TEAM D')}
            </span>
            <span className="text-[9px] text-amber-500 font-sans">Parcels</span>
          </div>
        </div>
      </div>

      {/* SECTION 2: BAGING HV - RINGKASAN */}
      <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
        <h2 className="text-green-800 text-sm font-bold tracking-wider mb-3 uppercase flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-green-600" />
          BAGING HV — RINGKASAN
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {/* Total TO */}
          <div className="bg-[#1f4e3c] text-white p-3 rounded-md text-center">
            <span className="block text-xs font-semibold opacity-90 uppercase">Total TO</span>
            <span className="block text-2xl md:text-3xl font-extrabold my-1 font-mono">{totalTO}</span>
            <span className="text-[10px] text-green-100">Tujuan Order</span>
          </div>
          {/* Total Parcel */}
          <div className="bg-emerald-800 text-white p-3 rounded-md text-center">
            <span className="block text-xs font-semibold opacity-90 uppercase">Total Parcel</span>
            <span className="block text-2xl md:text-3xl font-extrabold my-1 font-mono">{totalBagingParcels}</span>
            <span className="text-[10px] text-green-100">Koli Bagging</span>
          </div>
          {/* Done */}
          <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-md text-center">
            <span className="block text-xs font-bold text-emerald-800 uppercase flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              Done
            </span>
            <span className="block text-xl md:text-2xl font-bold mt-1 text-emerald-950 font-mono">{doneCount}</span>
            <span className="text-[9px] text-emerald-600">Diselesaikan</span>
          </div>
          {/* On Progress */}
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-md text-center">
            <span className="block text-xs font-bold text-amber-800 uppercase flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block animate-pulse"></span>
              On Progress
            </span>
            <span className="block text-xl md:text-2xl font-bold mt-1 text-amber-950 font-mono">{onProgressCount}</span>
            <span className="text-[9px] text-amber-600 font-sans">Proses</span>
          </div>
          {/* Pending */}
          <div className="bg-rose-50 border border-rose-200 p-3 rounded-md text-center">
            <span className="block text-xs font-bold text-rose-800 uppercase flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-pulse"></span>
              Pending
            </span>
            <span className="block text-xl md:text-2xl font-bold mt-1 text-rose-950 font-mono">{pendingCount}</span>
            <span className="text-[9px] text-rose-600">Tertunda</span>
          </div>
          {/* % Done */}
          <div className="bg-[#183e2f] text-green-100 p-3 rounded-md text-center border-l-4 border-l-emerald-400">
            <span className="block text-xs font-semibold uppercase font-sans">% Done</span>
            <span className="block text-2xl md:text-3xl font-extrabold my-1 font-mono">{percentDone}%</span>
            <span className="text-[10px] text-emerald-200">Kepatuhan</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SECTION 3: REKAP PER TEAM — BAGING HV (4 columns on large screens) */}
        <div className="lg:col-span-5 bg-white rounded-lg p-4 shadow-sm border border-slate-200">
          <h2 className="text-slate-800 text-sm font-bold tracking-wider mb-3 uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <Users className="w-4 h-4 text-indigo-600" />
            REKAP PER TEAM — BAGING HV
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#1e4620] text-white">
                  <th className="p-2 border border-slate-200 font-semibold">TEAM</th>
                  <th className="p-2 border border-slate-200 font-semibold">PIC</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">TOTAL TO</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">TOTAL PARCEL</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">DONE</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">ON PROG</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">PENDING</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">% DONE</th>
                </tr>
              </thead>
              <tbody>
                {teamRekap.map((t, idx) => (
                  <tr 
                    key={t.name} 
                    className={`hover:bg-slate-50 transition-colors ${
                      idx % 2 === 0 ? 'bg-slate-50/50' : 'bg-white'
                    }`}
                  >
                    <td className="p-2 border border-slate-200 font-semibold text-[#1f4e78]">
                      {t.name}
                    </td>
                    <td className="p-2 border border-slate-200 text-slate-700">{t.pic}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono font-medium">{t.totalTO}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono">{t.totalParcel}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono text-emerald-600 font-medium">{t.done}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono text-amber-600">{t.onProgress}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono text-rose-600">{t.pending}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono font-bold bg-green-50 text-green-800">
                      {t.percent}%
                    </td>
                  </tr>
                ))}
                {/* Total Row */}
                <tr className="bg-[#134e3a] text-white font-bold">
                  <td className="p-2 border border-slate-300" colSpan={2}>TOTAL</td>
                  <td className="p-2 border border-slate-300 text-center font-mono">{aggregateTeamTotals.totalTO}</td>
                  <td className="p-2 border border-slate-300 text-center font-mono">{aggregateTeamTotals.totalParcel}</td>
                  <td className="p-2 border border-slate-300 text-center font-mono">{aggregateTeamTotals.done}</td>
                  <td className="p-2 border border-slate-300 text-center font-mono">{aggregateTeamTotals.onProgress}</td>
                  <td className="p-2 border border-slate-300 text-center font-mono">{aggregateTeamTotals.pending}</td>
                  <td className="p-2 border border-slate-300 text-center font-mono bg-emerald-900 text-emerald-100">
                    {aggregateTeamTotals.percent}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 4: REKAP PER DESTINATION — BAGING HV (7 columns on large screens) */}
        <div className="lg:col-span-7 bg-white rounded-lg p-4 shadow-sm border border-slate-200">
          <h2 className="text-slate-800 text-sm font-bold tracking-wider mb-3 uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <TrendingUp className="w-4 h-4 text-green-600" />
            REKAP PER DESTINATION — BAGING HV
          </h2>
          <div className="overflow-y-auto max-h-[350px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[#1e4620] text-white z-10">
                <tr>
                  <th className="p-2 border border-slate-200 font-semibold">DESTINATION</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">TOTAL TO</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">TOTAL PARCEL</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">DONE</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center font-sans">PENDING / ON PROG</th>
                  <th className="p-2 border border-slate-200 font-semibold text-center">% DONE</th>
                </tr>
              </thead>
              <tbody>
                {destinationRekap.map((d, idx) => (
                  <tr 
                    key={d.name} 
                    className={`hover:bg-slate-50 transition-colors ${
                      idx % 2 === 0 ? 'bg-slate-50/50' : 'bg-white'
                    }`}
                  >
                    <td className="p-2 border border-slate-200 font-bold text-slate-800">
                      {d.name}
                    </td>
                    <td className="p-2 border border-slate-200 text-center font-mono font-medium text-slate-700">{d.totalTO}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono text-slate-600">{d.totalParcel}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono font-semibold text-emerald-600">{d.done}</td>
                    <td className="p-2 border border-slate-200 text-center font-mono text-rose-500">{d.pending}</td>
                    <td className={`p-2 border border-slate-200 text-center font-mono font-bold ${
                      parseFloat(d.percent) >= 80 ? 'bg-green-50 text-green-700' :
                      parseFloat(d.percent) > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-50 text-slate-400'
                    }`}>
                      {d.percent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-2 text-right">
            * Menampilkan 17 Hub Tujuan Transaksi Cikbar DC
          </div>
        </div>
      </div>
    </div>
  );
}
