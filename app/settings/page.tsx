"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { Building2, Save, Lock, ShieldAlert, KeyRound, DatabaseBackup, Download, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { logActivity } from '@/utils/helpers'; // ⚡ ADDED LOG IMPORT

export default function SettingsPage() {
  const { role } = useAuth();
  
  const [libraryName, setLibraryName] = useState('');
  const [isSavingBrand, setIsSavingBrand] = useState(false);

  const [targetRole, setTargetRole] = useState<'owner' | 'staff'>('staff');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingAuth, setIsSavingAuth] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        const savedName = await (window as any).electronAPI.getSetting('libraryName');
        if (savedName) setLibraryName(savedName);
      } else {
        const savedName = localStorage.getItem('libraryName');
        if (savedName) setLibraryName(savedName);
      }
    };
    fetchSettings();
  }, []);

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBrand(true);

    try {
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        await (window as any).electronAPI.saveSetting('libraryName', libraryName);
      } else {
        localStorage.setItem('libraryName', libraryName);
      }
      
      // ⚡ ACTIVITY LOG
      await logActivity('Settings Updated', `Changed library branding to "${libraryName}".`);

      toast.success("Library name updated!");
    } catch (error) {
      toast.error("Failed to save settings.");
    } finally {
      setIsSavingBrand(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword.length !== 4) {
      toast.error("PIN must be exactly 4 digits.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("PINs do not match!");
      return;
    }

    setIsSavingAuth(true);

    try {
      const dbKey = targetRole === 'owner' ? 'ownerPassword' : 'staffPassword';
      
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        await (window as any).electronAPI.saveSetting(dbKey, newPassword);
      } else {
        localStorage.setItem(dbKey, newPassword);
      }
      
      // ⚡ ACTIVITY LOG
      await logActivity('Security Update', `Modified the ${targetRole} PIN code.`);

      toast.success(`${targetRole.charAt(0).toUpperCase() + targetRole.slice(1)} PIN updated!`);
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error("Failed to update security.");
    } finally {
      setIsSavingAuth(false);
    }
  };

  const handleExportDatabase = async () => {
    if (typeof window === 'undefined' || !(window as any).electronAPI) {
      toast.error("Backups are only available in the Desktop App.");
      return;
    }

    setIsExporting(true);
    try {
      const result = await (window as any).electronAPI.exportDatabase();
      if (result.success) {
        // ⚡ ACTIVITY LOG
        await logActivity('Database Export', `Exported a secure backup of the system database.`);
        toast.success("Database backup saved successfully!");
      } else if (!result.canceled) {
        toast.error("Failed to export database.");
      }
    } catch (error) {
      toast.error("An error occurred during export.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportDatabase = async () => {
    if (typeof window === 'undefined' || !(window as any).electronAPI) {
      toast.error("Restores are only available in the Desktop App.");
      return;
    }

    const confirmed = window.confirm(
      "WARNING: Restoring a backup will OVERWRITE all current data. The application will restart automatically. Are you sure you want to proceed?"
    );

    if (!confirmed) return;

    setIsImporting(true);
    try {
      // We can't log this *after* success because the app instantly reboots!
      // So we log the attempt.
      await logActivity('Database Import', `Initiated system restore from backup file.`);

      const result = await (window as any).electronAPI.importDatabase();
      if (!result.success && !result.canceled) {
        toast.error("Failed to restore database: " + result.error);
        setIsImporting(false); 
      }
    } catch (error) {
      toast.error("An error occurred during import.");
      setIsImporting(false);
    }
  };

  if (role !== 'owner') {
    return (
      <div className="bg-[#F8FAFC] min-h-screen flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-2xl border border-slate-100 shadow-sm text-center max-w-md w-full">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Access Denied</h2>
          <p className="text-slate-500 mt-2 text-sm">Only the administrator can modify security protocols and database backups.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen space-y-6 pb-12">
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-800">System Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Configure your branding, security PINs, and manage data</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        
        {/* BRANDING CARD */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
            <div className="bg-blue-50 text-[#2563EB] p-2 rounded-lg">
              <Building2 size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Branding</h2>
              <p className="text-xs text-slate-500">Appears on receipts and reminders.</p>
            </div>
          </div>

          <form onSubmit={handleSaveBranding} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Library Name</label>
              <input 
                type="text" 
                required 
                placeholder="Enter Library Name"
                value={libraryName} 
                onChange={(e) => setLibraryName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium transition-all"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button 
                type="submit" 
                disabled={isSavingBrand}
                className="flex items-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-semibold transition-all shadow-sm disabled:opacity-70"
              >
                <Save size={18} /> {isSavingBrand ? 'Saving...' : 'Save Brand'}
              </button>
            </div>
          </form>
        </div>

        {/* SECURITY & PASSWORDS CARD */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-lg">
              <Lock size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Security PINs</h2>
              <p className="text-xs text-slate-500">Must be exactly 4 numeric digits.</p>
            </div>
          </div>

          <form onSubmit={handleSavePassword} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Select Account</label>
              <select 
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as 'owner' | 'staff')}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-800 font-medium transition-all cursor-pointer"
              >
                <option value="staff">Staff PIN</option>
                <option value="owner">Owner PIN (Admin)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">New 4-Digit PIN</label>
                <input 
                  type="password" 
                  maxLength={4}
                  required 
                  placeholder="0000"
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center tracking-[0.5em] px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-800 font-black transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Confirm PIN</label>
                <input 
                  type="password" 
                  maxLength={4}
                  required 
                  placeholder="0000"
                  value={confirmPassword} 
                  onChange={(e) => setConfirmPassword(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center tracking-[0.5em] px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-800 font-black transition-all"
                />
              </div>
            </div>

            <div className="pt-3 flex justify-end">
              <button 
                type="submit" 
                disabled={isSavingAuth || newPassword.length !== 4}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-semibold transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <KeyRound size={18} /> {isSavingAuth ? 'Updating...' : 'Update PIN'}
              </button>
            </div>
          </form>
        </div>

        {/* DATABASE BACKUP CARD */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm xl:col-span-2">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
            <div className="bg-purple-50 text-purple-600 p-2 rounded-lg">
              <DatabaseBackup size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Data Backup & Restore</h2>
              <p className="text-xs text-slate-500">Safely save or load your library's entire database file.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-800 mb-2">Export Backup</h3>
                <p className="text-sm text-slate-500 mb-6">Create a secure copy of your students, revenue, and settings. Save this file to a USB drive or cloud storage for safekeeping.</p>
              </div>
              <button 
                onClick={handleExportDatabase}
                disabled={isExporting}
                className="w-full flex justify-center items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-sm disabled:opacity-70"
              >
                <Download size={18} /> {isExporting ? 'Exporting...' : 'Export Database'}
              </button>
            </div>

            <div className="bg-red-50 p-6 rounded-xl border border-red-100 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-red-800 mb-2">Restore Backup</h3>
                <p className="text-sm text-red-600/80 mb-6 font-medium">Warning: Importing a database will permanently overwrite your current data. The app will restart automatically after importing.</p>
              </div>
              <button 
                onClick={handleImportDatabase}
                disabled={isImporting}
                className="w-full flex justify-center items-center gap-2 bg-white text-red-600 border-2 border-red-200 hover:border-red-600 hover:bg-red-50 px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-70"
              >
                <Upload size={18} /> {isImporting ? 'Restoring...' : 'Restore Database'}
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}