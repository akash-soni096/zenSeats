"use client"
import { useState, useEffect, useMemo } from 'react'; 
import DashboardStats from '@/components/DashboardStats';
import MonthlyRevenue from '@/components/MonthlyRevenue';
import QuickAddStudent from '@/components/QuickAddStudent'; 
import toast from 'react-hot-toast';
import { X, MessageCircle } from 'lucide-react'; 
import RenewModal from '@/components/RenewModal';
import { SavedStudent, Room, StudentFormData, TransactionRecord } from '@/types'; 
import { isExpired, isExpiringSoon, generateWhatsAppLink, getReminderMessage, logTransaction } from '@/utils/helpers'; // ⚡ IMPORTED isExpired
import { useAuth } from '@/components/AuthProvider'; 

export default function Home() {
  const { role } = useAuth(); 

  const [students, setStudents] = useState<SavedStudent[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [totalLibraryCapacity, setTotalLibraryCapacity] = useState(0);
  const [libraryName, setLibraryName] = useState("Scholar Canvas"); 
  
  const [currentMonthRevenue, setCurrentMonthRevenue] = useState(0);
  
  const [showExpiringModal, setShowExpiringModal] = useState(false); 
  const [renewingStudent, setRenewingStudent] = useState<SavedStudent | null>(null);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      try {
        const dbStudents = await (window as any).electronAPI.getStudents();
        setStudents(dbStudents || []); 
        
        const savedName = await (window as any).electronAPI.getSetting('libraryName');
        if (savedName) setLibraryName(savedName);

        const dbTransactions: TransactionRecord[] = await (window as any).electronAPI.getTransactions();
        calculateMonthlyRevenue(dbTransactions || []);

        const dbRooms: Room[] = await (window as any).electronAPI.getRooms();
        if (dbRooms) {
          setRooms(dbRooms);
          setTotalLibraryCapacity(dbRooms.reduce((sum, room) => sum + room.capacity, 0));
        }

      } catch (error) {
        console.error("🔴 DATABASE ERROR:", error);
      }
    } else {
      const savedStudents = localStorage.getItem('libraryStudents');
      if (savedStudents) setStudents(JSON.parse(savedStudents)); 
      
      const savedName = localStorage.getItem('libraryName');
      if (savedName) setLibraryName(savedName);

      const savedLedger = localStorage.getItem('libraryTransactions');
      if (savedLedger) calculateMonthlyRevenue(JSON.parse(savedLedger));

      const savedRooms = localStorage.getItem('libraryRooms');
      if (savedRooms) {
        const parsedRooms: Room[] = JSON.parse(savedRooms);
        setRooms(parsedRooms);
        setTotalLibraryCapacity(parsedRooms.reduce((sum, room) => sum + room.capacity, 0));
      }
    }
  };

  const calculateMonthlyRevenue = (ledger: TransactionRecord[]) => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const total = ledger.reduce((sum, transaction) => {
      const txDate = new Date(transaction.date);
      if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
        return sum + Number(transaction.amount);
      }
      return sum;
    }, 0);

    setCurrentMonthRevenue(total);
  };

  // ⚡ FIX: Filter out expired "ghost" students before counting occupancy
  const validStudents = useMemo(() => students.filter(s => !isExpired(s)), [students]);
  
  // ⚡ FIX: Calculate unique physical seats occupied, ignoring multi-shift overlaps
  const occupiedSeatsCount = new Set(validStudents.map(s => String(s.seatNumber))).size;

  const expiringStudents = useMemo(() => {
    // Only check currently valid students for upcoming expirations
    return validStudents.filter(student => isExpiringSoon(student, 3)); 
  }, [validStudents]);

  const handleAddStudent = async (newStudentData: StudentFormData & { id?: number }) => {
    const isDuplicate = students.some(s => s.phone === newStudentData.phone);
    if (isDuplicate) {
      toast.error("A student with this phone number is already registered!");
      return; 
    }

    try {
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        await logTransaction(newStudentData.id!, newStudentData.name, Number(newStudentData.amount), 'New Join');
      } else {
        const newId = newStudentData.id || Date.now();
        const newStudent = { ...newStudentData, id: newId } as SavedStudent;
        const updatedStudents = [...students, newStudent];
        setStudents(updatedStudents);
        localStorage.setItem('libraryStudents', JSON.stringify(updatedStudents));
        await logTransaction(newId, newStudent.name, Number(newStudent.amount), 'New Join');
      }
      
      toast.success(`Seat ${newStudentData.seatNumber} assigned to ${newStudentData.name}!`);
      refreshData();
    } catch (error) {
      toast.error("Failed to add student.");
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen space-y-8 pb-12 relative">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className={role === 'owner' ? "lg:col-span-2" : "lg:col-span-3"}>
         <QuickAddStudent 
            onAddStudent={handleAddStudent} 
            students={students}
            validRooms={rooms} 
          />
        </div>
        
        {role === 'owner' && (
          <div className="space-y-6">
             <MonthlyRevenue revenue={currentMonthRevenue} />
          </div>
        )}

      </div>

      <div>
        <h2 className="text-lg font-bold text-slate-800 mb-4">Seat Insights</h2>
        <DashboardStats 
          totalSeats={totalLibraryCapacity} 
          occupied={occupiedSeatsCount} // ⚡ NOW PASSING PERFECT UNIQUE SEAT COUNT
          expiringSoon={expiringStudents.length} 
          onExpiringClick={() => setShowExpiringModal(true)} 
        />
      </div>

      {showExpiringModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden p-6 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-800">Expiring Subscriptions</h2>
              <button onClick={() => setShowExpiringModal(false)} className="text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-lg"><X size={20}/></button>
            </div>
            
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              {expiringStudents.length === 0 ? (
                <p className="text-slate-500 text-center py-4">No subscriptions expiring within 3 days.</p>
              ) : (
                expiringStudents.map(student => (
                  <div key={student.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-slate-800">{student.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
                          Seat {student.seatNumber}
                        </span>
                        <p className="text-xs text-slate-500">{student.phone}</p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          const msg = getReminderMessage(student, libraryName);
                          const link = generateWhatsAppLink(student.phone, msg);
                          window.open(link, '_blank');
                        }}
                        className="bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white font-bold py-1.5 px-3 rounded-lg text-xs transition-colors flex items-center gap-1.5"
                        title="Send WhatsApp Reminder"
                      >
                        <MessageCircle size={14} /> REMIND
                      </button>

                      <button 
                        onClick={() => setRenewingStudent(student)}
                        className="bg-blue-100 text-blue-700 hover:bg-blue-600 hover:text-white font-bold py-1.5 px-4 rounded-lg text-xs transition-colors"
                      >
                        RENEW
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {renewingStudent && (
        <RenewModal 
          student={renewingStudent} 
          onClose={() => setRenewingStudent(null)} 
          onSuccess={refreshData} 
        />
      )}
    </div>
  );
}