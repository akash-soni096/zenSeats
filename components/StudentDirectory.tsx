"use client"
import { useState, useMemo } from 'react'; 
import { Trash2, Search, Filter, ArrowUpDown, FileText, MessageCircle, Edit2 } from 'lucide-react'; 
import { SavedStudent } from '@/types'; 
import { isExpiringSoon, generateWhatsAppLink, getReceiptMessage } from '@/utils/helpers';
import { useAuth } from '@/components/AuthProvider'; 

interface StudentDirectoryProps {
  students: SavedStudent[];
  onDeleteStudent?: (id: number) => void; 
  onRenewStudent?: (student: SavedStudent) => void; 
  onShowReceipt?: (student: SavedStudent) => void; 
  onEditStudent?: (student: SavedStudent) => void; 
  libraryName: string; 
}

export default function StudentDirectory({ students, onDeleteStudent, onRenewStudent, onShowReceipt, onEditStudent, libraryName }: StudentDirectoryProps) {
  const { role } = useAuth(); 
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'expiring'>('all');
  const [sortBy, setSortBy] = useState<'seat' | 'date'>('seat');

  const filteredAndSortedStudents = useMemo(() => {
    return students
      .filter((student: SavedStudent) => {
        const query = searchQuery.toLowerCase();
        const matchesSearch = 
          student.name.toLowerCase().includes(query) ||
          student.phone.includes(query) ||
          student.seatNumber.toString().includes(query) ||
          (student.slot && student.slot.toLowerCase().includes(query)); 

        // ⚡ FIX: Unified to strictly use a 3-day threshold to match the Dashboard
        const expiring = isExpiringSoon(student, 3);
        
        let matchesFilter = true;
        if (filterStatus === 'active') matchesFilter = !expiring;
        if (filterStatus === 'expiring') matchesFilter = expiring;

        return matchesSearch && matchesFilter;
      })
      .sort((a: SavedStudent, b: SavedStudent) => {
        if (sortBy === 'seat') return Number(a.seatNumber) - Number(b.seatNumber);
        return new Date(b.joinDate).getTime() - new Date(a.joinDate).getTime();
      });
  }, [students, searchQuery, filterStatus, sortBy]); 

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 space-y-4 md:space-y-0 md:flex md:justify-between md:items-center bg-slate-50/50">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Student Directory</h2>
          <p className="text-sm text-slate-500 mt-1">Manage {filteredAndSortedStudents.length} registered students</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" placeholder="Search name, phone, or seat..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full sm:w-64 transition-all"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'expiring')} 
              className="pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="expiring">Expiring Soon</option>
            </select>
          </div>
          <div className="relative">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value as 'seat' | 'date')} 
              className="pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
            >
              <option value="seat">Sort by Seat</option>
              <option value="date">Sort by Newest</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
              <th className="p-4 font-semibold">Student Name</th>
              <th className="p-4 font-semibold">Phone Number</th>
              <th className="p-4 font-semibold">Seat & Shift</th>
              <th className="p-4 font-semibold">Join Date</th>
              <th className="p-4 font-semibold">Plan Details</th>
              
              {/* ⚡ HIDE HEADER IF STAFF ⚡ */}
              {role === 'owner' && <th className="p-4 font-semibold">Amount Paid</th>}
              
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredAndSortedStudents.length === 0 ? (
              <tr>
                <td colSpan={role === 'owner' ? 8 : 7} className="p-12 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-400">
                    <Search size={32} className="mb-3 opacity-20" />
                    <p className="font-semibold text-slate-500">No students found.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredAndSortedStudents.map((student) => {
                // ⚡ FIX: Unified to strictly use a 3-day threshold to match the Dashboard
                const expiring = isExpiringSoon(student, 3);
                const durationVal = student.duration || student.durationMonths || '1';

                return (
                  <tr key={student.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="p-4 font-medium text-slate-800">{student.name}</td>
                    <td className="p-4 text-slate-600">{student.phone}</td>
                    <td className="p-4">
                      <div className="flex flex-col items-start gap-1">
                        <span className="bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded text-xs font-bold border border-blue-100">
                          {student.roomName && `${student.roomName} - `}Seat {student.seatNumber}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          {student.slot || 'Full Day'}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-slate-600 font-medium">{student.joinDate || 'N/A'}</td>
                    <td className="p-4 text-slate-600">
                      <span className="font-semibold text-slate-700">{durationVal}</span> {student.planType === 'Daily' ? 'Days' : 'Months'}
                    </td>
                    
                    {/* ⚡ HIDE AMOUNT DATA IF STAFF ⚡ */}
                    {role === 'owner' && (
                      <td className="p-4 font-bold text-slate-800">
                        {/* ⚡ FIX: Display amountPaid first, fall back to amount, then 0 */}
                        ₹ {Number(student.amountPaid ?? student.amount ?? 0).toLocaleString('en-IN')}
                      </td>
                    )}

                    <td className="p-4">
                      {expiring ? (
                        <span className="bg-orange-50 text-orange-600 border border-orange-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 w-fit shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span> Expiring
                        </span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 w-fit shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Active
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right flex justify-end items-center gap-2">
                      
                      <button 
                        onClick={() => {
                          const msg = getReceiptMessage(student, libraryName);
                          const link = generateWhatsAppLink(student.phone, msg);
                          window.open(link, '_blank');
                        }}
                        className="text-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors p-2 rounded-lg"
                        title="Send WhatsApp Receipt"
                      >
                        <MessageCircle size={18} />
                      </button>

                      {onShowReceipt && (
                        <button 
                          onClick={() => onShowReceipt(student)}
                          className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors p-2 rounded-lg"
                          title="Generate Receipt"
                        >
                          <FileText size={18} />
                        </button>
                      )}

                      {onRenewStudent && (
                        <button 
                          onClick={() => onRenewStudent(student)}
                          className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white font-bold py-1.5 px-4 rounded-lg text-xs transition-colors border border-blue-100 hover:border-blue-600"
                        >
                          RENEW
                        </button>
                      )}

                      {/* ⚡ EDIT BUTTON (OWNER ONLY) ⚡ */}
                      {role === 'owner' && onEditStudent && (
                        <button 
                          onClick={() => onEditStudent(student)}
                          className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors p-2 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Edit Student & Reallocate Seat"
                        >
                          <Edit2 size={18} />
                        </button>
                      )}
                      
                      {/* ⚡ DELETE BUTTON (OWNER ONLY) ⚡ */}
                      {role === 'owner' && onDeleteStudent && (
                        <button 
                          onClick={() => onDeleteStudent(student.id)}
                          className="text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors p-2 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Remove Student & Free Seat"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}