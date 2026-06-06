import React, { useState, useEffect } from 'react';
import { ReceiveRecord, BagingRecord } from './types';
import { INITIAL_RECEIVE_DATA, INITIAL_BAGING_DATA } from './initialData';
import DashboardSheet from './components/DashboardSheet';
import ComplianceSheet from './components/ComplianceSheet';
import ReceiveSheet from './components/ReceiveSheet';
import BagingSheet from './components/BagingSheet';
import PanduanSheet from './components/PanduanSheet';

// Import Google Auth and Google Sheets utilities
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  AUTHORIZED_EMAIL_LIST, 
  AUTHORIZED_DOMAINS 
} from './utils/firebaseAuth';
import { 
  createNewSpreadsheet, 
  syncAllToSheets 
} from './utils/googleSheets';
import { User } from 'firebase/auth';

import {
  Layers,
  Award,
  ClipboardCheck,
  PackageCheck,
  BookOpen,
  RefreshCw,
  FileDown,
  FileUp,
  Clock,
  Sparkles,
  Database,
  Plus
} from 'lucide-react';

type TabType = 'DASHBOARD' | 'COMPLIANCE' | 'RECEIVE HV' | 'BAGING HV' | 'PANDUAN';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('DASHBOARD');
  
  // State for rows
  const [receiveRecords, setReceiveRecords] = useState<ReceiveRecord[]>([]);
  const [bagingRecords, setBagingRecords] = useState<BagingRecord[]>([]);

  // Clock state
  const [currentTime, setCurrentTime] = useState<string>('');

  // User Authentication & Sync States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [localNeedsAuth, setLocalNeedsAuth] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  // Spreadsheet integration state
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(localStorage.getItem('cikbar_spreadsheet_id'));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<string | null>(localStorage.getItem('cikbar_last_synced'));
  const [tempSpreadsheetId, setTempSpreadsheetId] = useState<string>('');

  // 1. Initialise Auth State Check listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, cachedToken) => {
        setCurrentUser(user);
        setToken(cachedToken);
        setLocalNeedsAuth(false);
        setAuthError(null);
      },
      (error) => {
        setCurrentUser(null);
        setToken(null);
        setLocalNeedsAuth(true);
        if (error) {
          setAuthError(error);
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // 2. Load data from local storage on component mount
  useEffect(() => {
    const rx = localStorage.getItem('cikbar_receive_records');
    const bg = localStorage.getItem('cikbar_baging_records');

    if (rx) {
      try {
        setReceiveRecords(JSON.parse(rx));
      } catch (err) {
        setReceiveRecords(INITIAL_RECEIVE_DATA);
      }
    } else {
      setReceiveRecords(INITIAL_RECEIVE_DATA);
      localStorage.setItem('cikbar_receive_records', JSON.stringify(INITIAL_RECEIVE_DATA));
    }

    if (bg) {
      try {
        setBagingRecords(JSON.parse(bg));
      } catch (err) {
        setBagingRecords(INITIAL_BAGING_DATA);
      }
    } else {
      setBagingRecords(INITIAL_BAGING_DATA);
      localStorage.setItem('cikbar_baging_records', JSON.stringify(INITIAL_BAGING_DATA));
    }
  }, []);

  // 3. Keep clocks updated to WIB (UTC+7 representation)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      };
      setCurrentTime(now.toLocaleTimeString('id-ID', options) + ' WIB');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sync state with Google Sheets Helper (Autosync)
  const triggerAutoSync = async (
    authToken: string,
    sheetId: string,
    rx: ReceiveRecord[],
    bg: BagingRecord[]
  ) => {
    setIsSyncing(true);
    try {
      await syncAllToSheets(authToken, sheetId, bg, rx);
      const timeStr = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }) + ' WIB';
      setLastSynced(timeStr);
      localStorage.setItem('cikbar_last_synced', timeStr);
    } catch (err: any) {
      console.error('Auto sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Save updates helper
  const saveReceive = (data: ReceiveRecord[]) => {
    setReceiveRecords(data);
    localStorage.setItem('cikbar_receive_records', JSON.stringify(data));
    if (token && spreadsheetId) {
      triggerAutoSync(token, spreadsheetId, data, bagingRecords);
    }
  };

  const saveBaging = (data: BagingRecord[]) => {
    setBagingRecords(data);
    localStorage.setItem('cikbar_baging_records', JSON.stringify(data));
    if (token && spreadsheetId) {
      triggerAutoSync(token, spreadsheetId, receiveRecords, data);
    }
  };

  // Google OAuth Login & Logout handlers
  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setCurrentUser(res.user);
        setToken(res.accessToken);
        setLocalNeedsAuth(false);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Gagal login via Google.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (confirm('Apakah Anda yakin ingin Keluar (Logout) dari sistem?')) {
      await logout();
      setCurrentUser(null);
      setToken(null);
      setLocalNeedsAuth(true);
    }
  };

  // Google Sheets Action Handlers
  const handleCreateNewSheet = async () => {
    if (!token) return;
    setIsSyncing(true);
    try {
      const sheetId = await createNewSpreadsheet(token);
      setSpreadsheetId(sheetId);
      localStorage.setItem('cikbar_spreadsheet_id', sheetId);
      
      // Full Initial backup sync
      await syncAllToSheets(token, sheetId, bagingRecords, receiveRecords);
      const timeStr = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }) + ' WIB';
      setLastSynced(timeStr);
      localStorage.setItem('cikbar_last_synced', timeStr);
      
      alert('Spreadsheet baru berhasil dibuat di Google Drive Anda!\n\nNama Berkas: "Monitoring High-Value Cikarang Barat DC"\nSelanjutnya, data akan otomatis tersinkronisasi setiap kali ada penambahan atau perubahan!');
    } catch (err: any) {
      alert(`Gagal membuat Spreadsheet: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLinkExistingSheet = () => {
    if (!tempSpreadsheetId.trim()) {
      alert('Harap masukkan ID Spreadsheet atau Link URL Google Sheets terlebih dahulu.');
      return;
    }
    
    let extractedId = tempSpreadsheetId.trim();
    const urlMatch = extractedId.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (urlMatch && urlMatch[1]) {
      extractedId = urlMatch[1];
    }
    
    setSpreadsheetId(extractedId);
    localStorage.setItem('cikbar_spreadsheet_id', extractedId);
    alert('Berhasil menghubungkan ke Spreadsheet terpilih!\nMelakukan koordinasi sinkronisasi awal...');
    
    if (token) {
      triggerAutoSync(token, extractedId, receiveRecords, bagingRecords);
    }
  };

  const handleManualSync = async () => {
    if (!token || !spreadsheetId) return;
    setIsSyncing(true);
    try {
      await syncAllToSheets(token, spreadsheetId, bagingRecords, receiveRecords);
      const timeStr = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }) + ' WIB';
      setLastSynced(timeStr);
      localStorage.setItem('cikbar_last_synced', timeStr);
      alert('Sinkronisasi selesai! Seluruh data lokal dan Google Sheets telah sinkron dan mutakhir.');
    } catch (err: any) {
      alert(`Gagal sinkronisasi data: ${err.message}. Pastikan spreadsheet masih ada dan hak akses Google akun valid.`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUnlinkSheet = () => {
    if (confirm('Putuskan hubungan dengan Google Sheets saat ini? Data lokal di Web App tidak akan terhapus.')) {
      setSpreadsheetId(null);
      localStorage.removeItem('cikbar_spreadsheet_id');
      setLastSynced(null);
      localStorage.removeItem('cikbar_last_synced');
    }
  };

  // --- ACTIONS FOR RECEIVE RECORDS ---
  const handleAddReceive = (record: Omit<ReceiveRecord, 'id'>) => {
    const newRecord: ReceiveRecord = {
      ...record,
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    };
    saveReceive([newRecord, ...receiveRecords]);
  };

  const handleDeleteReceive = (id: string) => {
    const filtered = receiveRecords.filter((r) => r.id !== id);
    saveReceive(filtered);
  };

  const handleUpdateReceive = (id: string, updated: Partial<ReceiveRecord>) => {
    const updatedList = receiveRecords.map((r) => {
      if (r.id === id) {
        return { ...r, ...updated };
      }
      return r;
    });
    saveReceive(updatedList);
  };

  // --- ACTIONS FOR BAGING RECORDS ---
  const handleAddBaging = (record: Omit<BagingRecord, 'id'>) => {
    const newRecord: BagingRecord = {
      ...record,
      id: `bag_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    };
    saveBaging([newRecord, ...bagingRecords]);
  };

  const handleAddBagingBatch = (batch: Omit<BagingRecord, 'id'>[]) => {
    const newRecords: BagingRecord[] = batch.map((item, index) => ({
      ...item,
      id: `bag_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 5)}`,
    }));
    saveBaging([...newRecords, ...bagingRecords]);
  };

  const handleDeleteBaging = (id: string) => {
    const filtered = bagingRecords.filter((b) => b.id !== id);
    saveBaging(filtered);
  };

  const handleUpdateBaging = (id: string, updated: Partial<BagingRecord>) => {
    const updatedList = bagingRecords.map((b) => {
      if (b.id === id) {
        return { ...b, ...updated };
      }
      return b;
    });
    saveBaging(updatedList);
  };

  const handleClearBaging = () => {
    saveBaging([]);
  };

  // --- GLOBAL SYSTEM UTILITY ACTIONS ---
  const handleResetDatabase = () => {
    if (confirm('Lakukan factory reset? Tindakan ini akan mengembalikan data default Cikbar DC.')) {
      setReceiveRecords(INITIAL_RECEIVE_DATA);
      setBagingRecords(INITIAL_BAGING_DATA);
      localStorage.setItem('cikbar_receive_records', JSON.stringify(INITIAL_RECEIVE_DATA));
      localStorage.setItem('cikbar_baging_records', JSON.stringify(INITIAL_BAGING_DATA));
      if (token && spreadsheetId) {
        triggerAutoSync(token, spreadsheetId, INITIAL_RECEIVE_DATA, INITIAL_BAGING_DATA);
      }
      alert('Sistem berhasil di-reset ke template awal.');
    }
  };

  // Export dynamically to CSV for Microsoft Excel
  const handleExportCSV = () => {
    try {
      let csvContent = "data:text/csv;charset=utf-8,";
      
      // 1. Baging Section
      csvContent += "=== DATA BAGING HIGH-VALUE CIKBAR DC ===\r\n";
      csvContent += "TANGGAL,WAKTU,TO NUMBER,QTY PARCEL,DESTINATION,TEAM,PIC,PROJECT IBOX,STATUS\r\n";
      bagingRecords.forEach((b) => {
        csvContent += `"${b.tanggal}","${b.waktu}","${b.toNumber}",${b.qtyParcel},"${b.destination}","${b.team}","${b.pic}","${b.projectIbox}","${b.status}"\r\n`;
      });

      csvContent += "\r\n"; // Space separator

      // 2. Receive Section
      csvContent += "=== DATA RECEIVE HIGH-VALUE CIKBAR DC ===\r\n";
      csvContent += "TANGGAL,RT NUMBER,QTY PARCEL,TEAM,PIC\r\n";
      receiveRecords.forEach((r) => {
        csvContent += `"${r.tanggal}","${r.rtNumber}",${r.qtyParcel},"${r.team}","${r.pic}"\r\n`;
      });

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `cikbar_monitoring_hv_backup_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert('Gagal mengekspor berkas CSV.');
    }
  };

  // Render proper sub-page based on active tab
  const renderSheetContent = () => {
    switch (activeTab) {
      case 'DASHBOARD':
        return (
          <DashboardSheet 
            receiveRecords={receiveRecords} 
            bagingRecords={bagingRecords} 
          />
        );
      case 'COMPLIANCE':
        return (
          <ComplianceSheet 
            bagingRecords={bagingRecords} 
          />
        );
      case 'RECEIVE HV':
        return (
          <ReceiveSheet
            records={receiveRecords}
            onAddRecord={handleAddReceive}
            onDeleteRecord={handleDeleteReceive}
            onUpdateRecord={handleUpdateReceive}
          />
        );
      case 'BAGING HV':
        return (
          <BagingSheet
            records={bagingRecords}
            onAddRecord={handleAddBaging}
            onAddRecordsBatch={handleAddBagingBatch}
            onDeleteRecord={handleDeleteBaging}
            onUpdateRecord={handleUpdateBaging}
            onClearAllRecords={handleClearBaging}
          />
        );
      case 'PANDUAN':
        return <PanduanSheet />;
      default:
        return (
          <DashboardSheet 
            receiveRecords={receiveRecords} 
            bagingRecords={bagingRecords} 
          />
        );
    }
  };

  // Gatekeeper: If user needs authentication, show beautiful login portal
  if (localNeedsAuth) {
    return (
      <div className="min-h-screen bg-[#071909] text-slate-100 flex flex-col justify-center items-center p-4 selection:bg-emerald-500 selection:text-white">
        
        {/* UPPER EMBLEM CARD */}
        <div className="w-full max-w-md bg-slate-950 border border-emerald-800/40 rounded-2xl shadow-2xl p-8 flex flex-col items-center">
          
          <div className="p-4 bg-emerald-950 rounded-2xl border border-emerald-500/20 mb-6 flex items-center justify-center animate-bounce shadow-lg shadow-emerald-950/50">
            <Sparkles className="w-10 h-10 text-emerald-400" />
          </div>

          <div className="text-center mb-6">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-mono bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-500/20">
              INTERNAL WORKSTATION ONLY
            </span>
            <h1 className="text-xl md:text-2xl font-black text-white mt-4 tracking-tight">
              CIKARANG BARAT DC
            </h1>
            <p className="text-xs text-slate-400 uppercase tracking-widest mt-1 font-mono">
              High-Value Monitoring Terminal
            </p>
            <div className="w-12 h-[2px] bg-emerald-500 mx-auto mt-4 rounded"></div>
          </div>

          {/* POLICY WHITELIST CARD */}
          <div className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6 text-left">
            <h3 className="text-[11px] font-bold uppercase text-emerald-500 tracking-wider mb-2 flex items-center gap-1.5 font-mono">
              <Database className="w-3.5 h-3.5" /> Autentikasi Keamanan:
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Portal ini dilindungi dengan enkripsi tinggi. Harap masuk menggunakan Google Workspace Single Sign-On (SSO) perusahaan Anda untuk mendapatkan hak akses monitoring Cikarang Barat DC.
            </p>
          </div>

          {/* SIGN IN INTERACTION */}
          {authError && (
            <div className="w-full p-3.5 bg-red-950/60 border border-red-500/30 rounded-xl text-red-200 text-xs mb-6 text-center leading-relaxed">
              <span className="font-extrabold text-red-300 block uppercase mb-1 font-mono">Akses Ditolak / Gagal Login:</span>
              {authError}
            </div>
          )}

          <button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full relative flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-800 disabled:opacity-40 py-3 px-4 rounded-xl text-sm font-extrabold transition-all border border-slate-200 shadow-md hover:shadow-lg focus:outline-none hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            {isLoggingIn ? (
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
                <span className="text-slate-600 font-sans block">Menghubungkan Google...</span>
              </div>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span className="font-sans">Masuk dengan Akun Google</span>
              </>
            )}
          </button>

          <p className="text-[10px] text-slate-500 font-mono text-center mt-6">
            Workstation Security Protocol SPX v2.0
          </p>
        </div>
      </div>
    );
  }

  // Display the main app if logged in and authorized
  return (
    <div className="min-h-screen bg-slate-100/40 flex flex-col font-sans select-none antialiased">
      
      {/* TOP CONTROL HEAD CENTER (CORPORATE GRADE WITH OWNER IDENTITY) */}
      <header className="bg-[#123015] text-white border-b-2 border-emerald-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Workspace info & Live Clock */}
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-[#1e4620] rounded border border-emerald-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-300 uppercase tracking-widest font-mono">
                WORKSTATION SYSTEMS
              </div>
              <h1 className="text-sm md:text-base font-black tracking-tight flex items-center gap-1.5 font-sans">
                CIKARANG BARAT DC &bull; HIGH-VALUE MONITORING
              </h1>
            </div>
          </div>

          {/* User profile & Quick System controls */}
          <div className="flex flex-wrap items-center gap-3.5 self-end md:self-auto">
            
            {/* User Profile Block */}
            {currentUser && (
              <div className="flex items-center gap-2 bg-[#173e1a] border border-emerald-700/80 px-2.5 py-1 rounded-lg">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt="avatar"
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full border border-emerald-500 shrink-0"
                  />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white font-mono text-[10px] flex items-center justify-center uppercase font-bold shrink-0">
                    {currentUser.displayName ? currentUser.displayName[0] : 'U'}
                  </div>
                )}
                <div className="text-left leading-none">
                  <div className="text-[10px] font-bold text-white max-w-[130px] truncate">
                    {currentUser.displayName || currentUser.email}
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="text-[9px] text-emerald-300 hover:text-white hover:underline block font-mono mt-0.5"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}

            {/* Live Timestamp block */}
            <div className="bg-emerald-950 px-3 py-1.5 rounded-lg text-emerald-300 border border-emerald-800 text-xs font-mono flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{currentTime || 'Loading Time...'}</span>
            </div>

            {/* Actions group */}
            <div className="flex items-center gap-1 bg-[#1e4620] p-1 rounded border border-emerald-600">
              {/* Reset database */}
              <button
                onClick={handleResetDatabase}
                className="p-1 px-2 hover:bg-red-800 rounded transition text-[11px] text-white font-bold flex items-center gap-1 uppercase cursor-pointer"
                title="Factory Reset Data"
              >
                <Database className="w-3.5 h-3.5 text-red-300" /> Reset
              </button>
              
              <div className="w-[1px] h-4 bg-emerald-700 mx-1"></div>

              {/* Export backup */}
              <button
                onClick={handleExportCSV}
                className="p-1 px-2 hover:bg-emerald-700/80 rounded transition text-[11px] text-white font-bold flex items-center gap-1 uppercase cursor-pointer"
                title="Download Backup spreadsheet (.CSV)"
              >
                <FileDown className="w-3.5 h-3.5 text-yellow-300" /> Export Excel
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* GOOGLE SHEETS LIVE SYNC BAR */}
      <section className="bg-white border-b border-slate-200 py-3 shadow-sm select-text">
        <div className="max-w-7xl mx-auto px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Left info & Status badge */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-200">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 9H6v-2h12v2zm0-4H6V6h12v2zm0 8H6v-2h12v2z" fill="#0F9D58"/>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Integrasi Google Sheets Live
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                  spreadsheetId 
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200 animate-pulse'
                    : 'bg-amber-100 text-amber-800 border-amber-200'
                }`}>
                  {spreadsheetId ? 'Aktif Terhubung' : 'Pending Koneksi'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug mt-0.5 font-sans">
                {spreadsheetId 
                  ? `Sinkron otomatis untuk akun: ${currentUser?.email || 'Authorized PIC'}`
                  : `Kirim dan simpan data secara real-time ke spreadsheet email kantor Anda: diego.putra@spxexpress.com`
                }
              </p>
            </div>
          </div>

          {/* Right action controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {spreadsheetId ? (
              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                {/* Last synced timer bar */}
                <div className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] font-mono text-slate-600 flex items-center gap-1.5 w-full sm:w-auto">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Sync Terakhir: <strong className="text-slate-800">{lastSynced || 'Mulai Mengetik Data'}</strong></span>
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  {/* Open in Sheets button */}
                  <a
                    href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 sm:flex-initial px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition border border-emerald-200 flex items-center justify-center gap-1 shadow-sm"
                    title="Buka Spreadsheet di Google Sheets"
                  >
                    Buka Spreadsheet
                  </a>

                  {/* Manual Sync button */}
                  <button
                    onClick={handleManualSync}
                    disabled={isSyncing}
                    className="flex-1 sm:flex-initial px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm disabled:opacity-50 cursor-pointer"
                    title="Sinkronisasikan ulang seluruh database lokal"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Menyinkronkan...' : 'Kirim Ulang'}
                  </button>

                  {/* Disconnect button */}
                  <button
                    onClick={handleUnlinkSheet}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-500 rounded-lg text-xs font-bold border border-slate-200 cursor-pointer transition-all"
                    title="Putuskan sambungan Spreadsheet saat ini"
                  >
                    Putuskan
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                
                {/* ID Input container */}
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-1 w-full sm:w-auto shadow-sm">
                  <input
                    type="text"
                    placeholder="Link URL / ID Google Sheets Kantor..."
                    value={tempSpreadsheetId}
                    onChange={(e) => setTempSpreadsheetId(e.target.value)}
                    className="bg-transparent text-xs text-slate-800 placeholder-slate-400 px-2 py-1 w-full sm:w-56 outline-none border-none font-sans"
                  />
                  <button
                    onClick={handleLinkExistingSheet}
                    className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[11px] font-bold transition outline-none cursor-pointer shrink-0"
                  >
                    Hubungkan
                  </button>
                </div>

                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest font-mono text-center w-full sm:w-auto shrink-0">
                  ATAU
                </span>

                {/* Auto Create button */}
                <button
                  onClick={handleCreateNewSheet}
                  disabled={isSyncing}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm hover:scale-[1.01] active:scale-95 cursor-pointer w-full sm:w-auto shrink-0"
                >
                  <Plus className="w-4 h-4 text-emerald-200" />
                  {isSyncing ? 'Membuat GSheets...' : 'Buat Spreadsheet Baru (Instan)'}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* REACT TABS EMULATION (GOOGLE SHEETS REPLICATOR) */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-1 sm:px-4 flex items-end">
          
          {/* DASHBOARD TAB */}
          <button
            onClick={() => setActiveTab('DASHBOARD')}
            className={`flex items-center gap-1.5 py-3.5 px-3 sm:px-5 text-xs font-bold transition-all border-b-2 select-none uppercase ${
              activeTab === 'DASHBOARD'
                ? 'border-emerald-600 text-emerald-700 font-extrabold bg-emerald-50/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50/60'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          {/* COMPLIANCE TAB */}
          <button
            onClick={() => setActiveTab('COMPLIANCE')}
            className={`flex items-center gap-1.5 py-3.5 px-3 sm:px-5 text-xs font-bold transition-all border-b-2 select-none uppercase ${
              activeTab === 'COMPLIANCE'
                ? 'border-emerald-600 text-emerald-700 font-extrabold bg-emerald-50/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50/60'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Compliance</span>
          </button>

          {/* RECEIVE HV TAB */}
          <button
            onClick={() => setActiveTab('RECEIVE HV')}
            className={`flex items-center gap-1.5 py-3.5 px-3 sm:px-5 text-xs font-bold transition-all border-b-2 select-none uppercase ${
              activeTab === 'RECEIVE HV'
                ? 'border-emerald-600 text-emerald-700 font-extrabold bg-emerald-50/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50/60'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Receive HV</span>
          </button>

          {/* BAGING HV TAB */}
          <button
            onClick={() => setActiveTab('BAGING HV')}
            className={`flex items-center gap-1.5 py-3.5 px-3 sm:px-5 text-xs font-bold transition-all border-b-2 select-none uppercase ${
              activeTab === 'BAGING HV'
                ? 'border-emerald-600 text-emerald-700 font-extrabold bg-emerald-50/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50/60'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5" />
            <span>Baging HV</span>
            {bagingRecords.length > 0 && (
              <span className="text-[9px] px-1.5 py-0.5 bg-emerald-600 text-white rounded-full font-mono scale-90">
                {bagingRecords.length}
              </span>
            )}
          </button>

          {/* PANDUAN MANUAL TAB */}
          <button
            onClick={() => setActiveTab('PANDUAN')}
            className={`flex items-center gap-1.5 py-3.5 px-3 sm:px-5 text-xs font-bold transition-all border-b-2 select-none uppercase ${
              activeTab === 'PANDUAN'
                ? 'border-emerald-600 text-emerald-700 font-extrabold bg-emerald-50/20'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50/60'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Panduan</span>
          </button>

        </div>
      </nav>

      {/* DISPLAY ZONE WITH BOUNDED WIDTH */}
      <main className="flex-1 max-w-7xl w-full mx-auto pb-12">
        {renderSheetContent()}
      </main>

      {/* BRAND FOOTER CRADLE */}
      <footer className="bg-white border-t border-slate-200 py-3 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-[11px] text-slate-400 font-mono">
          <div>High-Value Synchronization Terminal &bull; Cikarang Barat DC v26.0 (Built on React &amp; Tailwind CSS)</div>
        </div>
      </footer>

    </div>
  );
}
