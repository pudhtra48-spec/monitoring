import React, { useState } from 'react';
import { ReceiveRecord, TEAMS, TeamType } from '../types';
import { Plus, Trash2, Calendar, FileText, CheckCircle2, RefreshCw, Clipboard, FileDown } from 'lucide-react';

interface ReceiveSheetProps {
  records: ReceiveRecord[];
  onAddRecord: (record: Omit<ReceiveRecord, 'id'>) => void;
  onDeleteRecord: (id: string) => void;
  onUpdateRecord: (id: string, updated: Partial<ReceiveRecord>) => void;
}

export default function ReceiveSheet({
  records,
  onAddRecord,
  onDeleteRecord,
  onUpdateRecord,
}: ReceiveSheetProps) {
  // Inputs state
  const [tanggal, setTanggal] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [rtNumber, setRtNumber] = useState('');
  const [qtyParcel, setQtyParcel] = useState<number>(0);
  const [selectedTeam, setSelectedTeam] = useState<TeamType>('TEAM A');

  // Copy Receive data to Clipboard in TSV format for direct paste to Excel/Google Sheets
  const handleCopyReceive = () => {
    try {
      const headers = "TANGGAL\tRT NUMBER\tQTY (PARCEL)\tTEAM\tPIC";
      const rows = records.map(r => 
        `${r.tanggal}\t${r.rtNumber}\t${r.qtyParcel}\t${r.team}\t${r.pic}`
      ).join('\n');
      
      const tsvContent = `${headers}\n${rows}`;
      navigator.clipboard.writeText(tsvContent);
      alert('Tabel receive berhasil disalin ke Clipboard!\n\nSilakan langsung buka Excel atau Google Sheets, pilih sel (misal A1) lalu tekan Ctrl+V (Paste) untuk memindahkan seluruh kolom secara rapi dan otomatis.');
    } catch (err) {
      alert('Gagal menyalin data ke Clipboard.');
    }
  };

  // Download Receive data separately which aligns perfectly in single spreadsheet imports
  const handleDownloadCSV = () => {
    try {
      // Adding UTF-8 BOM so Excel opens it with correct encoding and separating columns automatically
      let csvContent = "\uFEFF";
      csvContent += "TANGGAL,RT NUMBER,QTY PARCEL,TEAM,PIC\r\n";
      records.forEach((r) => {
        csvContent += `"${r.tanggal}","${r.rtNumber}",${r.qtyParcel},"${r.team}","${r.pic}"\r\n`;
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const encodedUri = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `cikbar_receive_records_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert('Gagal mengekspor berkas CSV.');
    }
  };

  // Find PIC based on selected team
  const resolvedPic = TEAMS.find((t) => t.id === selectedTeam)?.pic || 'Didi';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rtNumber.trim()) {
      alert('Mohon masukkan nomor RT yang valid!');
      return;
    }

    onAddRecord({
      tanggal,
      rtNumber: rtNumber.toUpperCase(),
      qtyParcel: Number(qtyParcel) || 0,
      team: selectedTeam,
      pic: resolvedPic,
    });

    // Reset some states
    setRtNumber('');
    setQtyParcel(0);
  };

  return (
    <div id="receive_sheet" className="p-1 sm:p-4 md:p-6 bg-slate-50 text-slate-800 space-y-6">
      {/* BANNER */}
      <div className="bg-[#1f4e78] text-white p-4 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight uppercase">
            MONITORING HV RECEIVE — CIKBAR DC
          </h1>
          <p className="text-xs text-blue-100 mt-1 font-mono">
            Pencatatan Kedatangan RT (High-Value Receive Cargo) &bull; Sinkron Otomatis
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Copy Table Button */}
          <button
            onClick={handleCopyReceive}
            disabled={records.length === 0}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold font-sans transition flex items-center gap-1 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            title="Salin tabel ke format Excel/Sheets"
          >
            <Clipboard className="w-3.5 h-3.5" /> Salin Tabel (ke Excel)
          </button>

          {/* Download CSV Button */}
          <button
            onClick={handleDownloadCSV}
            disabled={records.length === 0}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold font-sans transition flex items-center gap-1 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            title="Unduh Tabel Receive sebagai file CSV terpisah"
          >
            <FileDown className="w-3.5 h-3.5" /> Unduh Receive (.CSV)
          </button>

          <div className="text-xs bg-blue-900/40 px-2 py-1.5 rounded inline-block font-mono border border-blue-700 text-blue-100 self-stretch flex items-center">
            Total Data: {records.length} RT
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* DATA ENTRY FORM PANEL (5 columns) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-lg shadow-sm border border-slate-200">
          <h2 className="text-[#1f4e78] font-bold text-sm uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-blue-600" />
            Pencatatan RT Baru
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* TANGGAL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-500" />
                Tanggal Masuk
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                required
              />
            </div>

            {/* RT NUMBER */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1">
                <FileText className="w-3 h-3 text-slate-500" />
                RT Number
              </label>
              <input
                type="text"
                placeholder="CONTOH: RT-20260606-A01"
                value={rtNumber}
                onChange={(e) => setRtNumber(e.target.value)}
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono"
                required
              />
            </div>

            {/* QTY PARCEL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Quantity Parcel (Koli)
              </label>
              <input
                type="number"
                min="0"
                value={qtyParcel === 0 ? '' : qtyParcel}
                onChange={(e) => setQtyParcel(Number(e.target.value))}
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono"
                placeholder="Jumlah koli parcel"
                required
              />
            </div>

            {/* TEAM FIELD */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Petugas Team Pelaksana
              </label>
              <select
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value as TeamType)}
                className="w-full text-xs p-2 border border-slate-300 rounded focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
              >
                {TEAMS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} ({t.pic})
                  </option>
                ))}
              </select>
            </div>

            {/* PIC PREVIEW */}
            <div className="bg-slate-50 p-2.5 rounded border border-slate-100 text-xs">
              <span className="text-slate-500">Auto-Resolved PIC: </span>
              <span className="font-bold text-[#1f4e78] font-sans">{resolvedPic}</span>
            </div>

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="w-full py-2 bg-[#1f4e78] hover:bg-blue-800 text-white font-bold text-xs rounded shadow transition flex items-center justify-center gap-1.5 uppercase"
            >
              <Plus className="w-4 h-4" /> Simpan Data Receive
            </button>
          </form>
        </div>

        {/* DATA CONTAINER SPREADSHEEET PREVIEW (8 columns) */}
        <div className="lg:col-span-8 bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-col h-full">
          <div className="flex items-center justify-between mb-3 border-b border-indigo-50 pb-2">
            <h2 className="text-slate-800 font-bold text-sm uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Tabel Spreadsheet Receive HV
            </h2>
            <div className="text-[10px] text-slate-400 font-mono">
              Double-click nilai untuk edit secara langsung
            </div>
          </div>

          <div className="overflow-x-auto flex-1 min-h-[350px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#1f4e78] text-white">
                  <th className="p-2 border border-slate-300 w-1/4">TANGGAL</th>
                  <th className="p-2 border border-slate-300 w-1/4">RT NUMBER</th>
                  <th className="p-2 border border-slate-300 w-1/6 text-center">QTY PARCEL</th>
                  <th className="p-2 border border-slate-300 w-1/6">TEAM</th>
                  <th className="p-2 border border-slate-300 w-1/6">PIC</th>
                  <th className="p-2 border border-slate-300 text-center w-12">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 font-mono bg-slate-50/50">
                      Belum ada data kedatangan RT. Silakan gunakan form untuk memasukkan data baru.
                    </td>
                  </tr>
                ) : (
                  records.map((r, idx) => (
                    <tr 
                      key={r.id} 
                      className={`hover:bg-blue-50/20 transition-colors ${
                        idx % 2 === 0 ? 'bg-slate-50/30' : 'bg-white'
                      }`}
                    >
                      {/* Tanggal */}
                      <td className="p-2 border border-slate-200">
                        <input
                          type="date"
                          value={r.tanggal}
                          onChange={(e) => onUpdateRecord(r.id, { tanggal: e.target.value })}
                          className="w-full bg-transparent border-0 font-mono focus:bg-white focus:ring-1 focus:ring-blue-500 rounded p-0.5 text-xs text-slate-700"
                        />
                      </td>

                      {/* RT Number */}
                      <td className="p-2 border border-slate-200">
                        <input
                          type="text"
                          value={r.rtNumber}
                          onChange={(e) => onUpdateRecord(r.id, { rtNumber: e.target.value.toUpperCase() })}
                          className="w-full bg-transparent border-0 font-mono font-semibold focus:bg-white focus:ring-1 focus:ring-blue-500 rounded p-0.5 text-xs text-slate-800"
                        />
                      </td>

                      {/* Qty Parcel */}
                      <td className="p-2 border border-slate-200 text-center">
                        <input
                          type="number"
                          value={r.qtyParcel}
                          onChange={(e) => onUpdateRecord(r.id, { qtyParcel: Number(e.target.value) || 0 })}
                          className="w-16 bg-transparent border-0 font-mono text-center focus:bg-white focus:ring-1 focus:ring-blue-500 rounded p-0.5 text-xs text-slate-700 inline-block"
                        />
                      </td>

                      {/* Team */}
                      <td className="p-2 border border-slate-200">
                        <select
                          value={r.team}
                          onChange={(e) => {
                            const newTeam = e.target.value as TeamType;
                            const newPic = TEAMS.find((t) => t.id === newTeam)?.pic || '';
                            onUpdateRecord(r.id, { team: newTeam, pic: newPic });
                          }}
                          className="w-full bg-transparent border-0 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded p-0.5 text-xs text-indigo-700 font-semibold"
                        >
                          {TEAMS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.id}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* PIC */}
                      <td className="p-2 border border-slate-200 font-sans text-slate-700">
                        {r.pic}
                      </td>

                      {/* Actions */}
                      <td className="p-2 border border-slate-200 text-center">
                        <button
                          onClick={() => {
                            if (confirm('Hapus data receive RT ini?')) {
                              onDeleteRecord(r.id);
                            }
                          }}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition"
                          title="Hapus RT"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
