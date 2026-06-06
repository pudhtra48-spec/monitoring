import React, { useState } from 'react';
import { BagingRecord, TEAMS, DESTINATIONS, TeamType, StatusType } from '../types';
import { Clipboard, ListPlus, Trash2, HelpCircle, FileDown, CheckCircle, Zap, AlertCircle } from 'lucide-react';

interface BagingSheetProps {
  records: BagingRecord[];
  onAddRecord: (record: Omit<BagingRecord, 'id'>) => void;
  onAddRecordsBatch: (records: Omit<BagingRecord, 'id'>[]) => void;
  onDeleteRecord: (id: string) => void;
  onUpdateRecord: (id: string, updated: Partial<BagingRecord>) => void;
  onClearAllRecords: () => void;
}

export default function BagingSheet({
  records,
  onAddRecord,
  onAddRecordsBatch,
  onDeleteRecord,
  onUpdateRecord,
  onClearAllRecords,
}: BagingSheetProps) {
  // Input Defaults for Batch/Bulk
  const [defaultTeam, setDefaultTeam] = useState<TeamType>('TEAM A');
  const [defaultDestination, setDefaultDestination] = useState<string>('Malang DC');
  const [defaultStatus, setDefaultStatus] = useState<StatusType>('Done');
  const [defaultIbox, setDefaultIbox] = useState<string>('Yes');
  const [defaultQty, setDefaultQty] = useState<number>(0);
  
  // Bulk paste text area input
  const [bulkText, setBulkText] = useState('');
  const [showNotification, setShowNotification] = useState<'success' | 'none'>('none');
  const [notificationCount, setNotificationCount] = useState(0);

  // Single row input state
  const [singleTO, setSingleTO] = useState('');
  const [singleQty, setSingleQty] = useState<number>(0);

  // Copy Baging data to Clipboard in TSV format for direct paste to Excel/Google Sheets
  const handleCopyBaging = () => {
    try {
      const headers = "TANGGAL\tWAKTU\tTO NUMBER\tQTY (PARCEL)\tDESTINATION\tTEAM\tPIC\tPROJECT IBOX\tSTATUS";
      const rows = records.map(r => 
        `${r.tanggal}\t${r.waktu}\t${r.toNumber}\t${r.qtyParcel}\t${r.destination}\t${r.team}\t${r.pic}\t${r.projectIbox}\t${r.status}`
      ).join('\n');
      
      const tsvContent = `${headers}\n${rows}`;
      navigator.clipboard.writeText(tsvContent);
      alert('Tabel baging berhasil disalin ke Clipboard!\n\nSilakan langsung buka Excel atau Google Sheets, pilih sel (misal A1) lalu tekan Ctrl+V (Paste) untuk memindahkan seluruh kolom secara rapi dan otomatis.');
    } catch (err) {
      alert('Gagal menyalin data ke Clipboard.');
    }
  };

  // Download Baging data separately which aligns perfectly in single spreadsheet imports
  const handleDownloadCSV = () => {
    try {
      // Adding UTF-8 BOM so Excel opens it with correct encoding and separating columns automatically
      let csvContent = "\uFEFF";
      csvContent += "TANGGAL,WAKTU,TO NUMBER,QTY PARCEL,DESTINATION,TEAM,PIC,PROJECT IBOX,STATUS\r\n";
      records.forEach((b) => {
        csvContent += `"${b.tanggal}","${b.waktu}","${b.toNumber}",${b.qtyParcel},"${b.destination}","${b.team}","${b.pic}","${b.projectIbox}","${b.status}"\r\n`;
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const encodedUri = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `cikbar_baging_records_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert('Gagal mengekspor berkas CSV.');
    }
  };

  // Triggered when user pastes into the dedicated Bulk Panel
  const handleBulkProcess = () => {
    if (!bulkText.trim()) {
      alert('Kolom tempel masih kosong! Silakan salin data TO dari website SPX terlebih dahulu.');
      return;
    }

    // Parse TO numbers from text: split by newlines, spaces, commas, or semicolons
    const lines = bulkText.split(/[\n,;\t\s]+/);
    const validTOs = lines
      .map(line => line.trim())
      .filter(line => line.length > 3); // Avoid small noise items

    if (validTOs.length === 0) {
      alert('Tidak ditemukan kode TO Number yang valid dari teks yang Anda tempel.');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const now = new Date();
    
    const newRecordsBatch: Omit<BagingRecord, 'id'>[] = validTOs.map((toNum, index) => {
      // Small adjustment of seconds so they display staggered in sequence
      const itemTime = new Date(now.getTime() + index * 1000);
      const waktuStr = itemTime.toTimeString().split(' ')[0] || '12:00:00';
      const resolvedPic = TEAMS.find(t => t.id === defaultTeam)?.pic || 'Didi';

      return {
        tanggal: todayStr,
        waktu: waktuStr,
        toNumber: toNum.toUpperCase(),
        qtyParcel: defaultQty,
        destination: defaultDestination,
        team: defaultTeam,
        pic: resolvedPic,
        projectIbox: defaultIbox,
        status: defaultStatus,
      };
    });

    onAddRecordsBatch(newRecordsBatch);
    setNotificationCount(validTOs.length);
    setShowNotification('success');
    setBulkText('');

    setTimeout(() => {
      setShowNotification('none');
    }, 4000);
  };

  // Dedicated paste handler inside the table's "TO Number" inputs for direct spreadsheet paste
  const handleCellPaste = (e: React.ClipboardEvent<HTMLInputElement>, recordId: string, currentIdx: number) => {
    const pastedText = e.clipboardData.getData('Text');
    if (!pastedText) return;

    // Split text to see if there are multiple lines/tokens
    const tokens = pastedText.split(/[\n,;\t\s]+/)
      .map(t => t.trim())
      .filter(t => t.length > 2);

    if (tokens.length <= 1) {
      // Normal single paste, let browser handle or auto-add timestamp if empty
      // We will automatically populate Date and Time for this row
      const todayStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toTimeString().split(' ')[0] || '12:00:00';
      
      onUpdateRecord(recordId, {
        tanggal: todayStr,
        waktu: timeStr,
        toNumber: tokens[0] || pastedText.trim()
      });
      return;
    }

    // MULTIPLE TO NUMBERS DETECTED!
    e.preventDefault(); // Stop default browser single-box paste

    const todayStr = new Date().toISOString().split('T')[0];
    const now = new Date();
    
    // First token goes to current row
    const recordToUpdate = records.find(r => r.id === recordId);
    if (recordToUpdate) {
      onUpdateRecord(recordId, {
        tanggal: todayStr,
        waktu: now.toTimeString().split(' ')[0],
        toNumber: tokens[0]
      });
    }

    // Remaining tokens are processed as a new batch!
    const extraBatch: Omit<BagingRecord, 'id'>[] = tokens.slice(1).map((toNum, index) => {
      const itemTime = new Date(now.getTime() + (index + 1) * 1000);
      const waktuStr = itemTime.toTimeString().split(' ')[0];
      const refBaging = recordToUpdate || records[records.length - 1];

      return {
        tanggal: todayStr,
        waktu: waktuStr,
        toNumber: toNum.toUpperCase(),
        qtyParcel: refBaging?.qtyParcel || 0,
        destination: refBaging?.destination || 'Malang DC',
        team: refBaging?.team || 'TEAM A',
        pic: refBaging?.pic || 'Didi',
        projectIbox: refBaging?.projectIbox || 'Yes',
        status: refBaging?.status || 'Done',
      };
    });

    onAddRecordsBatch(extraBatch);
    
    setNotificationCount(tokens.length);
    setShowNotification('success');
    setTimeout(() => {
      setShowNotification('none');
    }, 4000);
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleTO.trim()) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toTimeString().split(' ')[0] || '12:00:00';
    const resolvedPic = TEAMS.find(t => t.id === defaultTeam)?.pic || 'Didi';

    onAddRecord({
      tanggal: todayStr,
      waktu: timeStr,
      toNumber: singleTO.trim().toUpperCase(),
      qtyParcel: Number(singleQty) || 0,
      destination: defaultDestination,
      team: defaultTeam,
      pic: resolvedPic,
      projectIbox: defaultIbox,
      status: defaultStatus
    });

    setSingleTO('');
    setSingleQty(0);
  };

  return (
    <div id="baging_sheet" className="p-1 sm:p-4 md:p-6 bg-slate-50 text-slate-800 space-y-6">
      {/* BANNER */}
      <div className="bg-[#1e4620] text-white p-4 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight uppercase">
            MONITORING HV BAGING — CIKBAR DC
          </h1>
          <p className="text-xs text-green-100 mt-1 font-mono">
            Sistem Auto-Timestamp Tanggal &amp; Waktu &bull; Cepat, Akurat &bull; Multi-Paste Friendly
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Copy Table Button */}
          <button
            onClick={handleCopyBaging}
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
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold font-sans transition flex items-center gap-1 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            title="Unduh Tabel Baging sebagai file CSV terpisah yang sejajar"
          >
            <FileDown className="w-3.5 h-3.5" /> Unduh Baging (.CSV)
          </button>

          {/* Clear Sheet Button */}
          <button
            onClick={() => {
              if (confirm('Apakah Anda yakin ingin menghapus seluruh data pada tabel Bagging?')) {
                onClearAllRecords();
              }
            }}
            className="px-3 py-1.5 bg-red-800 hover:bg-red-900 text-white rounded text-xs font-semibold font-sans transition flex items-center gap-1 shadow-sm"
          >
            <Trash2 className="w-3.5 h-3.5" /> Bersihkan Sheet
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}
      {showNotification === 'success' && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 text-emerald-800 p-4 rounded shadow-sm flex items-center gap-2 animate-fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="text-xs">
            <span className="font-bold">Sinkronisasi Berhasil!</span> Berhasil memproses <span className="underline font-bold">{notificationCount} TO Number</span> dan menambahkan Tanggal &amp; Waktu otomatis. Data telah tersinkronisasi ke Dashboard.
          </div>
        </div>
      )}

      {/* DUAL WORKSPACE: BULK PASTE VS MANUAL ENTRY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT WORKSPACE: QUICK SYNCHRONIZATION WORKSPACE (SPX BULK WRITER) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-lg shadow-md border-t-4 border-[#1e4620] space-y-4">
          <div className="flex items-center gap-2 font-bold text-sm text-[#1e4620] uppercase pb-2 border-b border-slate-100">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            <h2>Sistem Tempel Cepat SPX (Multi-Paste)</h2>
          </div>
          
          <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
            Salin/Copy kumpulan TO Number dari website SPX / Excel dan tempelkan langsung di bawah ini. Tanggal &amp; waktu akan disematkan secara real-time untuk setiap data!
          </p>

          <div className="space-y-4">
            {/* AREA PASTE */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1 flex items-center gap-1">
                <Clipboard className="w-3.5 h-3.5 text-blue-500" />
                Kolom Tempel TO Number (SPX Copy)
              </label>
              <textarea
                rows={5}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="TEMPELKAN KODE DISINI&#10;Contoh:&#10;TO-SPX-1200381&#10;TO-SPX-1200382&#10;TO-SPX-1200383"
                className="w-full text-xs p-2.5 border border-slate-300 rounded focus:border-green-600 focus:ring-1 focus:ring-green-600 font-mono bg-slate-50 placeholder:text-slate-400 leading-normal"
              />
            </div>

            {/* DEFAULT CONFIG FOR BATCH */}
            <div className="bg-slate-50 p-3 rounded border border-slate-200 text-xs space-y-3">
              <div className="font-bold text-slate-700 text-[10px] uppercase tracking-wider">
                Pengaturan Default Batch
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Team */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Team</label>
                  <select
                    value={defaultTeam}
                    onChange={(e) => setDefaultTeam(e.target.value as TeamType)}
                    className="w-full text-[11px] p-1 border border-slate-300 rounded bg-white"
                  >
                    {TEAMS.map(t => (
                      <option key={t.id} value={t.id}>{t.id}</option>
                    ))}
                  </select>
                </div>

                {/* Destination */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Tujuan</label>
                  <select
                    value={defaultDestination}
                    onChange={(e) => setDefaultDestination(e.target.value)}
                    className="w-full text-[11px] p-1 border border-slate-300 rounded bg-white"
                  >
                    {DESTINATIONS.map(d => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {/* Status */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Status</label>
                  <select
                    value={defaultStatus}
                    onChange={(e) => setDefaultStatus(e.target.value as StatusType)}
                    className="w-full text-[11px] p-1 border border-slate-300 rounded bg-white"
                  >
                    <option value="Done">Done</option>
                    <option value="On Progress">On Progress</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                {/* Project Ibox */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Ibox</label>
                  <select
                    value={defaultIbox}
                    onChange={(e) => setDefaultIbox(e.target.value)}
                    className="w-full text-[11px] p-1 border border-slate-300 rounded bg-white"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                    <option value="">Empty</option>
                  </select>
                </div>

                {/* Default Qty */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={defaultQty}
                    onChange={(e) => setDefaultQty(Number(e.target.value) || 0)}
                    className="w-full text-[11px] p-1 border border-slate-300 rounded bg-white text-center font-mono"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleBulkProcess}
              className="w-full py-2.5 bg-[#1e4620] hover:bg-emerald-800 text-white font-extrabold text-xs rounded transition flex items-center justify-center gap-1.5 shadow uppercase"
            >
              <Zap className="w-4 h-4 text-yellow-300" /> Proses &amp; Sinkronisasi Otomatis!
            </button>
          </div>

          {/* SINGLE MANUAL ADD SECTION */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-700 uppercase mb-2">Pencatatan Alternatif (Satu Per Satu)</h3>
            <form onSubmit={handleAddSingle} className="flex gap-2">
              <input
                type="text"
                placeholder="TO Number..."
                value={singleTO}
                onChange={(e) => setSingleTO(e.target.value)}
                className="flex-1 text-xs p-1.5 border border-slate-300 rounded font-mono"
              />
              <input
                type="number"
                placeholder="Qty..."
                value={singleQty === 0 ? '' : singleQty}
                onChange={(e) => setSingleQty(Number(e.target.value) || 0)}
                className="w-16 text-xs p-1.5 border border-slate-300 rounded text-center font-mono"
              />
              <button
                type="submit"
                className="px-3 bg-slate-800 hover:bg-slate-900 text-white rounded font-bold text-xs"
              >
                +
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT WORKSPACE: POWERFUL INTERACTIVE SPREADSHEEET TABLE (8 columns) */}
        <div className="lg:col-span-8 bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-col h-full">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 border-b border-emerald-50 pb-2 gap-2">
            <div>
              <h2 className="text-[#1e4620] font-bold text-sm uppercase tracking-wider flex items-center gap-1.5">
                <ListPlus className="w-4 h-4 text-emerald-600" />
                Spreadsheet Baging HV — Live Grid
              </h2>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Jumlah order terdaftar: <span className="font-bold text-emerald-700">{records.length} Baris</span>
              </div>
            </div>
            
            {/* INFORMATIVE LEGEND */}
            <div className="p-2 bg-emerald-50 rounded border border-emerald-100 text-[10px] text-[#1e4620] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <div>
                Tempel/Paste di kolom <span className="font-bold select-all">TO NUMBER</span> untuk menyematkan tanggal/waktu otomatis secara instan.
              </div>
            </div>
          </div>

          <div className="overflow-x-auto flex-1 min-h-[400px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[#1e4620] text-white z-20">
                <tr>
                  <th className="p-2 border border-slate-300 w-24">TANGGAL</th>
                  <th className="p-2 border border-slate-300 w-20">WAKTU</th>
                  <th className="p-2 border border-slate-300 w-44">TO NUMBER</th>
                  <th className="p-2 border border-slate-300 w-16 text-center">QTY</th>
                  <th className="p-2 border border-slate-300 w-32">DESTINATION</th>
                  <th className="p-2 border border-slate-300 w-20">TEAM</th>
                  <th className="p-2 border border-slate-300 w-16">I-BOX</th>
                  <th className="p-2 border border-slate-300 w-20 text-center">STATUS</th>
                  <th className="p-2 border border-slate-300 text-center w-8">DEL</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-slate-400 font-mono bg-slate-50/50">
                      Belum ada data Bagging terdaftar. Silakan gunakan panel kiri "Sistem Tempel Cepat SPX" untuk memasukkan data lewat batch copy-paste agar waktu tercatat presisi!
                    </td>
                  </tr>
                ) : (
                  records.map((r, idx) => (
                    <tr 
                      key={r.id} 
                      className={`hover:bg-emerald-50/30 transition-colors ${
                        idx % 2 === 0 ? 'bg-slate-50/30' : 'bg-white'
                      }`}
                    >
                      {/* Tanggal */}
                      <td className="p-2 border border-slate-200">
                        <input
                          type="date"
                          value={r.tanggal}
                          onChange={(e) => onUpdateRecord(r.id, { tanggal: e.target.value })}
                          className="w-full bg-transparent border-0 font-mono focus:bg-white focus:ring-1 focus:ring-green-500 rounded p-0.5 text-[11px] text-slate-700"
                        />
                      </td>

                      {/* Waktu */}
                      <td className="p-2 border border-slate-200">
                        <input
                          type="text"
                          value={r.waktu}
                          onChange={(e) => onUpdateRecord(r.id, { waktu: e.target.value })}
                          className="w-full bg-transparent border-0 font-mono focus:bg-white focus:ring-1 focus:ring-green-500 rounded p-0.5 text-[11px] text-slate-700"
                        />
                      </td>

                      {/* TO Number (Listen for Pasteur events!) */}
                      <td className="p-2 border border-slate-200 bg-emerald-50/10">
                        <input
                          type="text"
                          placeholder="PASTE TO DISINI"
                          value={r.toNumber}
                          onPaste={(e) => handleCellPaste(e, r.id, idx)}
                          onChange={(e) => {
                            // If just manually typing, update as typing
                            onUpdateRecord(r.id, { toNumber: e.target.value.toUpperCase() });
                          }}
                          className="w-full bg-transparent border-0 font-mono font-bold focus:bg-white focus:ring-1 focus:ring-green-600 rounded p-0.5 text-[11px] text-slate-800 placeholder:text-slate-300 placeholder:italic select-all"
                        />
                      </td>

                      {/* Qty Parcel */}
                      <td className="p-2 border border-slate-200 text-center">
                        <input
                          type="number"
                          value={r.qtyParcel}
                          min="0"
                          onChange={(e) => onUpdateRecord(r.id, { qtyParcel: Number(e.target.value) || 0 })}
                          className="w-12 bg-transparent border-0 font-mono text-center focus:bg-white focus:ring-1 focus:ring-green-500 rounded p-0.5 text-[11px] text-slate-700 inline-block"
                        />
                      </td>

                      {/* Destination */}
                      <td className="p-2 border border-slate-200">
                        <select
                          value={r.destination}
                          onChange={(e) => onUpdateRecord(r.id, { destination: e.target.value })}
                          className="w-full bg-transparent border-0 focus:bg-white focus:ring-1 focus:ring-green-500 rounded p-0.5 text-[11px] text-slate-700 font-medium"
                        >
                          {DESTINATIONS.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                        </select>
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
                          className="w-full bg-transparent border-0 focus:bg-white focus:ring-1 focus:ring-green-500 rounded p-0.5 text-[11px] text-indigo-700 font-semibold"
                        >
                          {TEAMS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.id}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Project IBOX */}
                      <td className="p-2 border border-slate-200">
                        <select
                          value={r.projectIbox}
                          onChange={(e) => onUpdateRecord(r.id, { projectIbox: e.target.value })}
                          className="w-full bg-transparent border-0 focus:bg-white focus:ring-1 focus:ring-green-500 rounded p-0.5 text-[11px] text-slate-700 font-mono"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                          <option value="">-</option>
                        </select>
                      </td>

                      {/* Status */}
                      <td className="p-1 border border-slate-200 text-center">
                        <select
                          value={r.status}
                          onChange={(e) => onUpdateRecord(r.id, { status: e.target.value as StatusType })}
                          className={`w-full border-0 focus:bg-white focus:ring-1 focus:ring-green-500 rounded px-1.5 py-0.5 text-[10px] font-bold text-center uppercase tracking-wide cursor-pointer select-none ${
                            r.status === 'Done' ? 'bg-emerald-100 text-emerald-800' :
                            r.status === 'On Progress' ? 'bg-yellow-105 bg-amber-100 text-amber-800' :
                            'bg-rose-100 text-rose-800'
                          }`}
                        >
                          <option value="Done" className="bg-white text-emerald-800 font-bold">DONE</option>
                          <option value="On Progress" className="bg-white text-amber-800 font-bold">ON PROGRESS</option>
                          <option value="Pending" className="bg-white text-rose-800 font-bold font-sans">PENDING</option>
                        </select>
                      </td>

                      {/* Delete Action */}
                      <td className="p-2 border border-slate-200 text-center">
                        <button
                          onClick={() => onDeleteRecord(r.id)}
                          className="text-red-400 hover:text-red-700 p-0.5 rounded hover:bg-red-50 transition"
                          title="Hapus Baris"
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
          
          {/* SPREADSHEET FOOTER INFORMATION */}
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-400 font-mono gap-2 border-t border-slate-100 pt-2">
            <div>
              &bull; Cara Edit: Ganti data di bidang manapun, perubahan akan langsung disimpan ke sistem sync.
            </div>
            <div>
              &bull; Cikbar DC HighValue Storage &copy; 2026
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
