"use client"
import React, { createContext, useContext, useState, useEffect } from 'react';
import { Lock, ShieldAlert, KeyRound, User, Database } from 'lucide-react';
import toast from 'react-hot-toast';
import Image from 'next/image';

type Role = 'owner' | 'staff' | null;

interface AuthContextType {
  role: Role;
  login: (pin: string, attemptedRole: Role) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [setupComplete, setSetupComplete] = useState(false);
  const [dbFatalError, setDbFatalError] = useState<string | null>(null);

  const [pinInput, setPinInput] = useState('');
  const [selectedRole, setSelectedRole] = useState<'owner' | 'staff'>('staff');
  const [setupOwnerPin, setSetupOwnerPin] = useState('');
  const [setupStaffPin, setSetupStaffPin] = useState('');

  useEffect(() => {
    const initAuth = async () => {
      try {
        let ownerPw = null;
        if (typeof window !== 'undefined' && (window as any).electronAPI) {
          ownerPw = await (window as any).electronAPI.getSetting('ownerPassword');
        } else {
          ownerPw = localStorage.getItem('ownerPassword');
        }

        if (ownerPw) {
          setSetupComplete(true);
        } else {
          setSetupComplete(false);
        }

        const activeSession = localStorage.getItem('scholar_role') as Role;
        if (activeSession === 'owner' || activeSession === 'staff') {
          setRole(activeSession);
        }

      } catch (error) {
        console.error("Auth Init Error:", error);
        setDbFatalError("Unable to securely connect to the database.");
      } finally {
        setIsChecking(false);
      }
    };

    initAuth();
  }, []);

  const login = async (pin: string, attemptedRole: Role) => {
    try {
      let actualPin = null;
      const dbKey = attemptedRole === 'owner' ? 'ownerPassword' : 'staffPassword';

      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        actualPin = await (window as any).electronAPI.getSetting(dbKey);
      } else {
        actualPin = localStorage.getItem(dbKey);
      }

      if (!actualPin) {
        toast.error(`PIN not found.`);
        return false;
      }

      if (pin === actualPin) {
        setRole(attemptedRole);
        localStorage.setItem('scholar_role', attemptedRole as string);
        toast.success(`Logged in as ${attemptedRole}`);
        return true;
      } else {
        toast.error("Incorrect PIN");
        return false;
      }
    } catch (error) {
      toast.error("Database error during login.");
      return false;
    }
  };

  const logout = () => {
    setRole(null);
    localStorage.removeItem('scholar_role');
    toast.success("Logged out");
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (setupOwnerPin.length !== 4 || setupStaffPin.length !== 4) {
      toast.error("PINs must be 4 digits.");
      return;
    }

    try {
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        await (window as any).electronAPI.saveSetting('ownerPassword', setupOwnerPin);
        await (window as any).electronAPI.saveSetting('staffPassword', setupStaffPin);
        await (window as any).electronAPI.saveSetting('libraryName', 'ZenSeats');
      } else {
        localStorage.setItem('ownerPassword', setupOwnerPin);
        localStorage.setItem('staffPassword', setupStaffPin);
        localStorage.setItem('libraryName', 'ZenSeats');
      }
      
      setSetupComplete(true);
      toast.success("System secured.");
    } catch (error) {
      toast.error("Failed to save settings.");
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.length !== 4) {
      toast.error("PIN must be 4 digits.");
      return;
    }
    await login(pinInput, selectedRole);
    setPinInput('');
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center text-blue-500">
          <Lock size={48} className="mb-4 opacity-50" />
          <p className="text-slate-400 font-bold tracking-widest text-sm uppercase">Loading...</p>
        </div>
      </div>
    );
  }

  if (dbFatalError) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 text-center">
        <div className="bg-slate-800 p-8 rounded-2xl max-w-md w-full border border-red-500/30">
          <Database size={40} className="text-red-500 mx-auto mb-6" />
          <h1 className="text-2xl font-black text-white mb-2">Connection Failed</h1>
          <p className="text-slate-400 text-sm mb-6">{dbFatalError}</p>
          <button onClick={() => window.location.reload()} className="w-full py-3 bg-red-600 text-white rounded-xl font-bold">Retry</button>
        </div>
      </div>
    );
  }

  if (!setupComplete) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl max-w-md w-full shadow-2xl">
          <div className="flex justify-center mb-6">
            <Image src="/logo.jpg" alt="ZenSeats Logo" width={80} height={80} className="rounded-2xl" />
          </div>
          <h1 className="text-2xl font-black text-slate-800 text-center mb-2">System Setup</h1>
          <form onSubmit={handleSetupSubmit} className="space-y-6">
            <div className="bg-blue-50 p-5 rounded-xl">
              <label className="block text-sm font-bold text-blue-900 mb-2">Admin PIN</label>
              <input type="password" maxLength={4} required value={setupOwnerPin} onChange={(e) => setSetupOwnerPin(e.target.value.replace(/\D/g, ''))} className="w-full text-center px-4 py-3 border border-blue-200 rounded-xl font-black text-xl"/>
            </div>
            <div className="bg-slate-50 p-5 rounded-xl">
              <label className="block text-sm font-bold text-slate-700 mb-2">Staff PIN</label>
              <input type="password" maxLength={4} required value={setupStaffPin} onChange={(e) => setSetupStaffPin(e.target.value.replace(/\D/g, ''))} className="w-full text-center px-4 py-3 border border-slate-200 rounded-xl font-black text-xl"/>
            </div>
            <button type="submit" className="w-full bg-[#2563EB] text-white font-bold py-4 rounded-xl text-lg">Start ZenSeats</button>
          </form>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl max-w-sm w-full shadow-2xl">
          <div className="text-center mb-8 flex flex-col items-center">
            <Image src="/logo.jpg" alt="ZenSeats Logo" width={100} height={100} className="rounded-2xl mb-2" />
            <p className="text-slate-500 font-medium mt-2">Premium Study Hall Manager</p>
          </div>
          <form onSubmit={handleLoginSubmit} className="space-y-6">
            <div className="flex bg-slate-100 p-1.5 rounded-xl">
              <button type="button" onClick={() => setSelectedRole('staff')} className={`flex-1 py-2.5 text-sm font-bold rounded-lg ${selectedRole === 'staff' ? 'bg-white text-slate-800' : 'text-slate-500'}`}>Staff Login</button>
              <button type="button" onClick={() => setSelectedRole('owner')} className={`flex-1 py-2.5 text-sm font-bold rounded-lg ${selectedRole === 'owner' ? 'bg-[#2563EB] text-white' : 'text-slate-500'}`}>Owner Login</button>
            </div>
            <input type="password" maxLength={4} required autoFocus value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))} className="w-full text-center tracking-[0.5em] py-4 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-800 font-black text-2xl" />
            <button type="submit" className="w-full bg-slate-800 text-white font-bold py-4 rounded-xl text-lg">Unlock</button>
          </form>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={{ role, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth error');
  return context;
} 