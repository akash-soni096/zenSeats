"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { ShieldAlert, Activity, Search, User, ShieldCheck } from 'lucide-react';

interface Log {
  id: string;
  timestamp: string;
  role: string;
  action: string;
  details: string;
}

export default function LogsPage() {
  const { role } = useAuth();
  const [logs, setLogs] = useState<Log[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        const dbLogs = await (window as any).electronAPI.getLogs();
        setLogs(dbLogs || []);
      } else {
        const savedLogs = localStorage.getItem('libraryLogs');
        if (savedLogs) setLogs(JSON.parse(savedLogs));
      }
    };
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => 
    log.details.toLowerCase().includes(searchTerm.toLowerCase()) || 
    log.action.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 🔒 SECURITY CHECK: Block Staff Access
  if (role !== 'owner') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <ShieldAlert size={64} className="text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-slate-800">Access Denied</h1>
        <p className="text-slate-500 mt-2">Activity logs are strictly restricted to the Library Owner.</p>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-2xl border border-slate-100 shadow-sm gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">System Logs</h1>
          <p className="text-sm text-slate-500 mt-1">Audit trail of recent staff and owner actions.</p>
        </div>
        
        <div className="relative w-full md:w-64">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search logs..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium transition-all"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50 shadow-sm">
              <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <th className="p-4 font-semibold w-48">Date & Time</th>
                <th className="p-4 font-semibold w-32">User Role</th>
                <th className="p-4 font-semibold w-48">Action</th>
                <th className="p-4 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-slate-500 font-semibold">
                    No activity logs found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-slate-500 text-sm font-medium whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} at {new Date(log.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="p-4">
                      <span className={`flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                        log.role === 'Owner' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {log.role === 'Owner' ? <ShieldCheck size={12}/> : <User size={12}/>}
                        {log.role}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-slate-800 text-sm">{log.action}</td>
                    <td className="p-4 text-slate-600 text-sm">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}