"use client"
import { useState, useEffect, useMemo } from 'react';
import { SavedStudent, TransactionRecord, Room } from '@/types'; 
import { useAuth } from '@/components/AuthProvider'; 
import { ShieldAlert, TrendingUp, ArrowUpRight, Users, PieChart, Clock, Calendar, Activity } from 'lucide-react'; 
import { isExpired } from '@/utils/helpers'; // ⚡ ADDED IMPORT

export default function AnalyticsPage() {
  const { role } = useAuth(); 
  
  const [students, setStudents] = useState<SavedStudent[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [txFilter, setTxFilter] = useState<'today' | 'month' | 'all'>('today');

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      try {
        const dbStudents = await (window as any).electronAPI.getStudents();
        setStudents(dbStudents || []);

        const dbTransactions = await (window as any).electronAPI.getTransactions();
        setTransactions(dbTransactions || []);

        const dbRooms = await (window as any).electronAPI.getRooms();
        setRooms(dbRooms || []);
      } catch (error) {
        console.error("Failed to fetch analytics data:", error);
      }
    } else {
      const savedStudents = localStorage.getItem('libraryStudents');
      if (savedStudents) setStudents(JSON.parse(savedStudents));

      const savedLedger = localStorage.getItem('libraryTransactions');
      if (savedLedger) setTransactions(JSON.parse(savedLedger));

      const savedRooms = localStorage.getItem('libraryRooms');
      if (savedRooms) setRooms(JSON.parse(savedRooms));
    }
  };

  // --- ⚡ METRICS CALCULATIONS (FIXED) ⚡ ---

  // 0. Filter out ghosts (expired students who haven't been swept yet)
  const validStudents = useMemo(() => students.filter(s => !isExpired(s)), [students]);

  // 1. Capacity & Occupancy (Fixed to count unique PHYSICAL seats)
  const totalCapacity = rooms.reduce((sum, room) => sum + room.capacity, 0);
  const activeStudentsCount = validStudents.length; 
  const occupiedSeatsCount = new Set(validStudents.map(s => String(s.seatNumber))).size; // ⚡ FIX: Unique seats only
  const occupancyRate = totalCapacity > 0 ? Math.round((occupiedSeatsCount / totalCapacity) * 100) : 0;

  // 2. Demographics (Shift & Plan)
  const demographics = useMemo(() => {
    const shifts = { 'Morning': 0, 'Evening': 0, 'Full Day': 0 };
    const plans = { 'Monthly': 0, 'Daily': 0 };

    // ⚡ FIX: Only count valid, active students in demographics
    validStudents.forEach(s => {
      if (s.slot && shifts[s.slot as keyof typeof shifts] !== undefined) shifts[s.slot as keyof typeof shifts]++;
      if (s.planType && plans[s.planType as keyof typeof plans] !== undefined) plans[s.planType as keyof typeof plans]++;
    });

    return { shifts, plans };
  }, [validStudents]);

  // 3. Available Years for Dropdown
  const availableYears = Array.from(new Set(
    transactions.map(tx => new Date(tx.date).getFullYear())
  )).sort((a, b) => b - a);

  if (!availableYears.includes(new Date().getFullYear())) {
    availableYears.unshift(new Date().getFullYear());
  }

  // 4. Revenue Calculations
  const monthlyRevenue = Array(12).fill(0);
  let totalYearlyRevenue = 0;

  transactions.forEach(tx => {
    const date = new Date(tx.date);
    if (date.getFullYear() === selectedYear) {
      const amount = Number(tx.amount) || 0;
      monthlyRevenue[date.getMonth()] += amount;
      totalYearlyRevenue += amount;
    }
  });

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const maxRevenue = Math.max(...monthlyRevenue, 1); 

  // 5. Filter Transactions
  const filteredTransactions = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    return transactions.filter(tx => {
      if (txFilter === 'all') return true;
      const txDate = new Date(tx.date);
      txDate.setHours(0, 0, 0, 0);

      if (txFilter === 'today') return txDate.getTime() === today.getTime();
      if (txFilter === 'month') return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
      return true;
    });
  }, [transactions, txFilter]);

  if (role !== 'owner') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <ShieldAlert size={64} className="text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-slate-800">Access Denied</h1>
        <p className="text-slate-500 mt-2">Financial analytics are restricted to the Library Owner.</p>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen space-y-6 pb-12">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-2xl border border-slate-100 shadow-sm gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Advanced Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">Live library metrics and financial performance</p>
        </div>
        
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Fiscal Year</label>
          <select 
            value={selectedYear} 
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"
          >
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI WIDGETS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-blue-50 p-2.5 rounded-xl text-[#2563EB]"><TrendingUp size={20}/></div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{selectedYear} Revenue</span>
          </div>
          <div>
            <h3 className="text-3xl font-black text-slate-800">₹{totalYearlyRevenue.toLocaleString('en-IN')}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-emerald-50 p-2.5 rounded-xl text-emerald-600"><Activity size={20}/></div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Live Occupancy</span>
          </div>
          <div className="flex items-end justify-between">
            <h3 className="text-3xl font-black text-slate-800">{occupancyRate}%</h3>
            {/* ⚡ UPDATED: Shows physical seats occupied instead of raw student count */}
            <p className="text-sm font-medium text-slate-500 mb-1">{occupiedSeatsCount} / {totalCapacity} Seats</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-purple-50 p-2.5 rounded-xl text-purple-600"><Calendar size={20}/></div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Plan Split</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-bold"><span className="text-slate-600">Monthly</span><span className="text-slate-800">{demographics.plans.Monthly}</span></div>
            <div className="flex justify-between text-sm font-bold"><span className="text-slate-600">Daily Pass</span><span className="text-slate-800">{demographics.plans.Daily}</span></div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-orange-50 p-2.5 rounded-xl text-orange-600"><Clock size={20}/></div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Shift Demographics</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold"><span className="text-slate-500">Full Day</span><span className="text-slate-800">{demographics.shifts['Full Day']}</span></div>
            <div className="flex justify-between text-xs font-bold"><span className="text-slate-500">Morning</span><span className="text-slate-800">{demographics.shifts['Morning']}</span></div>
            <div className="flex justify-between text-xs font-bold"><span className="text-slate-500">Evening</span><span className="text-slate-800">{demographics.shifts['Evening']}</span></div>
          </div>
        </div>

      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* REVENUE BAR CHART (Takes up 2/3 of space) */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm xl:col-span-2">
          <h3 className="text-lg font-bold text-slate-800 mb-8">Monthly Revenue for {selectedYear}</h3>
          
          <div className="flex items-end justify-between h-64 gap-2">
            {monthlyRevenue.map((amount, index) => {
              const heightPercentage = (amount / maxRevenue) * 100;
              const isCurrentMonth = new Date().getMonth() === index && selectedYear === new Date().getFullYear();

              return (
                <div key={index} className="flex flex-col items-center flex-1 group">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-xs font-bold py-1 px-2 rounded mb-2 whitespace-nowrap">
                    ₹ {amount.toLocaleString('en-IN')}
                  </div>
                  
                  <div 
                    className={`w-full max-w-[40px] rounded-t-lg transition-all duration-500 ${
                      isCurrentMonth ? 'bg-[#2563EB]' : 'bg-blue-200 group-hover:bg-blue-300'
                    }`}
                    style={{ height: `${Math.max(heightPercentage, 2)}%` }}
                  ></div>
                  
                  <div className={`text-xs mt-3 font-semibold ${isCurrentMonth ? 'text-[#2563EB]' : 'text-slate-400'}`}>
                    {monthNames[index]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DEMOGRAPHICS BARS (Takes up 1/3 of space) */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-8">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
              <PieChart size={20} className="text-[#2563EB]"/> Shift Breakdown
            </h3>
            <div className="space-y-4">
              {Object.entries(demographics.shifts).map(([shift, count]) => {
                const percentage = activeStudentsCount > 0 ? (count / activeStudentsCount) * 100 : 0;
                return (
                  <div key={shift}>
                    <div className="flex justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-600">{shift}</span>
                      <span className="text-slate-800">{count} students</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
              <Users size={20} className="text-purple-500"/> Plan Distribution
            </h3>
            <div className="space-y-4">
              {Object.entries(demographics.plans).map(([plan, count]) => {
                const percentage = activeStudentsCount > 0 ? (count / activeStudentsCount) * 100 : 0;
                return (
                  <div key={plan}>
                    <div className="flex justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-600">{plan} Pass</span>
                      <span className="text-slate-800">{count} students</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

      </div>

      {/* TRANSACTION LEDGER */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mt-8">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp size={20} className="text-[#2563EB]"/> Transaction Ledger
          </h2>
          
          <div className="flex bg-slate-200/50 p-1 rounded-xl w-fit">
            <button 
              onClick={() => setTxFilter('today')}
              className={`px-4 py-1.5 text-sm font-bold rounded-lg transition-colors ${txFilter === 'today' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Today
            </button>
            <button 
              onClick={() => setTxFilter('month')}
              className={`px-4 py-1.5 text-sm font-bold rounded-lg transition-colors ${txFilter === 'month' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              This Month
            </button>
            <button 
              onClick={() => setTxFilter('all')}
              className={`px-4 py-1.5 text-sm font-bold rounded-lg transition-colors ${txFilter === 'all' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              All Time
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50 shadow-sm">
              <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold">Student Name</th>
                <th className="p-4 font-semibold">Transaction Type</th>
                <th className="p-4 font-semibold text-right">Amount Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-slate-500 font-semibold">
                    No transactions found for the selected period.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-slate-600 font-medium whitespace-nowrap">
                      {new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="p-4 font-bold text-slate-800">{tx.studentName}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        tx.type === 'Renewal' ? 'bg-purple-50 text-purple-700 border border-purple-100' : 
                        tx.type === 'Refund' ? 'bg-red-50 text-red-700 border border-red-100' :
                        'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="p-4 text-right font-black text-slate-800 flex justify-end items-center gap-1">
                      <ArrowUpRight size={16} className={tx.type === 'Refund' ? 'text-red-500 transform rotate-90' : 'text-emerald-500'} />
                      ₹ {Number(tx.amount).toLocaleString('en-IN')}
                    </td>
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