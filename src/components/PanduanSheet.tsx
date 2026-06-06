import React from 'react';
import { BookOpen, Copy, Zap, Clock, ShieldCheck, Database, CalendarRange } from 'lucide-react';

export default function PanduanSheet() {
  return (
    <div id="panduan_sheet" className="p-1 sm:p-4 md:p-6 bg-slate-50 text-slate-800 space-y-6 max-w-4xl mx-auto">
      {/* HEADER BANNER */}
      <div className="bg-[#1f4e3c] text-white p-5 rounded-lg shadow-sm flex items-center gap-3">
        <BookOpen className="w-8 h-8 text-emerald-400 shrink-0" />
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">
            PANDUAN OPERASIONAL — CIKBAR DC MONITORING
          </h1>
          <p className="text-xs text-emerald-100 mt-0.5">
            Petunjuk penggunaan sistem otomatisasi waktu, sinkronisasi compliance, dan manajemen data.
          </p>
        </div>
      </div>

      {/* CORE FEATURES EXPLANATION CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Cara Tempel Cepat TO */}
        <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-[#1e4620] uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-3">
            <Copy className="w-4 h-4 text-emerald-600 font-sans" />
            1. Copy - Paste TO Number (Metode Cepat)
          </h3>
          <ol className="list-decimal list-inside text-xs text-slate-600 space-y-2 leading-relaxed">
            <li>Buka halaman web <span className="font-bold text-amber-600">SPX (Shopee Express)</span> yang memuat nomor TO.</li>
            <li>Sorot dan salin (Copy / Ctrl+C) nomor-nomor TO yang Anda perlukan.</li>
            <li>Masuk ke Tab <span className="font-bold text-emerald-700">Baging HV</span> pada sistem ini.</li>
            <li>Atur prefensi batch Anda di panel kiri (seperti Team pelaksana, Destination hub, dan Status).</li>
            <li>Tempelkan (Paste / Ctrl+V) daftar TO tadi ke dalam <span className="font-bold">Kolom Tempel TO Number</span>.</li>
            <li>Klik tombol <span className="font-bold text-emerald-700">Proses &amp; Sinkronisasi Otomatis!</span></li>
            <li>Setiap TO akan disematkan tanggal hari ini dan waktu detik pengerjaan secara berurutan dan instan!</li>
          </ol>
        </div>

        {/* Card 2: Cara Tempel Langsung Pada Tabel */}
        <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-[#1f4e78] uppercase flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-3">
            <Clock className="w-4 h-4 text-blue-600 font-sans" />
            2. Tempel Langsung ke Sel Grid Tabel
          </h3>
          <p className="text-xs text-slate-600 mb-2 leading-relaxed">
            Anda juga dapat langsung menempelkan kode TO layaknya Excel biasa ke dalam sel input TO:
          </p>
          <ul className="list-disc list-inside text-xs text-slate-600 space-y-2 leading-relaxed">
            <li>Klik sel input berlabel <span className="font-mono bg-slate-100 px-1 text-red-500">PASTE TO DISINI</span> pada kolom TO Number di tabel.</li>
            <li>Tekan <span className="font-bold">Ctrl+V</span> untuk menempelkan data.</li>
            <li>Jika teks berisi beberapa nomor TO terpisah baris/spasi, sistem akan otomatis mengurai semuanya, membaginya ke baris-baris baru, serta memberikan <span className="font-bold text-blue-600">Tanggal &amp; Waktu secara otomatis</span> layaknya fungsi macro!</li>
          </ul>
        </div>
      </div>

      {/* COMPLIANCE RULES */}
      <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200">
        <h3 className="text-sm font-bold text-[#134e3a] uppercase flex items-center gap-2 border-b border-slate-100 pb-2 mb-3">
          <CalendarRange className="w-4 h-4 text-[#134e3a]" />
          3. Sinkronisasi Kepatuhan &amp; Perhitungan Kinerja (Compliance)
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed mb-3">
          Sistem ini terintegrasi penuh secara real-time. Anda tidak perlu rumus rumit excel untuk menghitung data mingguan:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-emerald-50 rounded border border-emerald-100">
            <span className="font-bold block text-emerald-800">Minggu Pelaksanaan:</span>
            Tanggal input pada Baging HV akan dikonversi otomatis menjadi nomor minggu dalam setahun (misal: Tanggal 06 Juni dikategorikan sebagai <span className="font-bold">WK23</span>).
          </div>
          <div className="p-3 bg-indigo-50 rounded border border-indigo-100">
            <span className="font-bold block text-indigo-800">Indikator % Done:</span>
            Status pengerjaan <span className="font-bold text-emerald-600 font-mono">DONE</span> akan dihitung sebagai pemenuhan target, sedangkan status <span className="font-bold text-amber-600 font-mono">PENDING/ON PROGRESS</span> dianggap belum rampung.
          </div>
          <div className="p-3 bg-blue-50 rounded border border-blue-100">
            <span className="font-bold block text-blue-800">Visualisasi Grafik:</span>
            Grafik batang pada Tab <span className="font-bold">Compliance</span> memetakan compliance rate masing-masing team per minggu secara otomatis dan real-time.
          </div>
        </div>
      </div>

      {/* BACKUP & PERSISTENCE SECURITY */}
      <div className="bg-slate-100/80 p-5 rounded-lg border border-slate-200">
        <h3 className="text-sm font-bold text-slate-800 uppercase flex items-center gap-2 mb-2">
          <Database className="w-4.5 h-4.5 text-slate-700" />
          4. Keamanan Penyimpanan Data &bull; Offline Ready
        </h3>
        <p className="text-xs text-slate-605 leading-relaxed text-slate-600">
          Sistem monitoring ini menyimpan seluruh basis data pada memori penjelajah internet browser Anda secara otomatis (<span className="font-bold">localStorage</span>). Data Anda tidak akan hilang meskipun tab ditutup atau dijalankan tanpa koneksi internet. 
        </p>
        <div className="mt-3 flex gap-2">
          <div className="text-[11px] font-semibold text-slate-500 bg-white border border-slate-200 rounded px-2.5 py-1 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Storage Status: SECURE &bull; LOCAL PERSISTED
          </div>
        </div>
      </div>
    </div>
  );
}
