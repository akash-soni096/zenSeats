"use client"
import { useState, useEffect } from 'react';
import StudentDirectory from '@/components/StudentDirectory';
import { SavedStudent, Room } from '@/types'; 
import { X, Printer, Trash2 } from 'lucide-react'; 
import toast from 'react-hot-toast';
import RenewModal from '@/components/RenewModal'; 
import EditStudentModal from '@/components/EditStudentModal'; 
import DeleteStudentModal from '@/components/DeleteStudentModal'; 
import SweepModal from '@/components/SweepModal'; 
import { isExpired, logActivity } from '@/utils/helpers'; 

export default function StudentsPage() {
  const [students, setStudents] = useState<SavedStudent[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]); 
  const [libraryName, setLibraryName] = useState("ZenSeats"); 
  
  const [renewingStudent, setRenewingStudent] = useState<SavedStudent | null>(null);
  const [receiptStudent, setReceiptStudent] = useState<SavedStudent | null>(null);
  const [editingStudent, setEditingStudent] = useState<SavedStudent | null>(null); 
  const [studentToDelete, setStudentToDelete] = useState<SavedStudent | null>(null); 
  const [showSweepModal, setShowSweepModal] = useState(false); 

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
        const dbRooms = await (window as any).electronAPI.getRooms();
        if (dbRooms) setRooms(dbRooms);
      } catch (error) {
        console.error("🔴 DATABASE ERROR:", error);
      }
    } else {
      const savedStudents = localStorage.getItem('libraryStudents');
      if (savedStudents) setStudents(JSON.parse(savedStudents)); 
      const savedName = localStorage.getItem('libraryName');
      if (savedName) setLibraryName(savedName);
      const savedRooms = localStorage.getItem('libraryRooms');
      if (savedRooms) setRooms(JSON.parse(savedRooms));
    }
  };

  const expiredStudents = students.filter(s => isExpired(s));

  const handleSweepExpired = async (keepRevenue: boolean) => {
    const sweepCount = expiredStudents.length;

    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      try {
        for (const student of expiredStudents) {
          await (window as any).electronAPI.deleteStudent(student.id);
          if (!keepRevenue) {
            await (window as any).electronAPI.deleteStudentTransactions(student.id);
          }
        }
        await refreshData();
        await logActivity('Bulk Sweep', `Cleaned up ${sweepCount} expired students. Revenue ${keepRevenue ? 'kept' : 'voided'}.`);
        toast.success(`Removed ${sweepCount} expired students.`);
      } catch (error) {
        toast.error("Failed to sweep students.");
      }
    } else {
      const activeStudents = students.filter(s => !isExpired(s));
      setStudents(activeStudents);
      localStorage.setItem('libraryStudents', JSON.stringify(activeStudents));
      
      if (!keepRevenue) {
        const savedLedger = localStorage.getItem('libraryTransactions');
        if (savedLedger) {
          let ledger = JSON.parse(savedLedger);
          const expiredIds = expiredStudents.map(s => s.id);
          ledger = ledger.filter((t: any) => !expiredIds.includes(t.studentId));
          localStorage.setItem('libraryTransactions', JSON.stringify(ledger));
        }
      }

      await logActivity('Bulk Sweep', `Cleaned up ${sweepCount} expired students. Revenue ${keepRevenue ? 'kept' : 'voided'}.`);
      toast.success(`Removed ${sweepCount} expired students.`);
    }
    setShowSweepModal(false); 
  };

  const triggerDelete = (id: number) => {
    const student = students.find(s => s.id === id);
    if (student) setStudentToDelete(student);
  };

  const executeDelete = async (keepRevenue: boolean) => {
    if (!studentToDelete) return;
    const id = studentToDelete.id;
    const sName = studentToDelete.name; 

    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      try {
        await (window as any).electronAPI.deleteStudent(id);
        if (!keepRevenue) await (window as any).electronAPI.deleteStudentTransactions(id);
        await refreshData();
        await logActivity('Deleted Student', `Removed ${sName}. Revenue ${keepRevenue ? 'kept' : 'voided'}.`);
        toast.success("Student removed.");
      } catch (error) {
        toast.error("Failed to delete.");
      }
    } else {
      const updatedStudents = students.filter(student => student.id !== id);
      setStudents(updatedStudents);
      localStorage.setItem('libraryStudents', JSON.stringify(updatedStudents));

      if (!keepRevenue) {
        const savedLedger = localStorage.getItem('libraryTransactions');
        if (savedLedger) {
          const ledger = JSON.parse(savedLedger);
          const filteredLedger = ledger.filter((t: any) => t.studentId !== id);
          localStorage.setItem('libraryTransactions', JSON.stringify(filteredLedger));
        }
      }
      await logActivity('Deleted Student', `Removed ${sName}. Revenue ${keepRevenue ? 'kept' : 'voided'}.`);
      toast.success("Student removed.");
    }
    setStudentToDelete(null);
  };

  const handleSaveEdit = async (updatedStudent: SavedStudent) => {
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      try {
        await (window as any).electronAPI.updateStudent(updatedStudent);
        await refreshData();
        await logActivity('Edited Profile', `Modified details for ${updatedStudent.name}.`);
        toast.success("Updated successfully!");
      } catch (error) {
        toast.error("Failed to update.");
      }
    } else {
      const updatedList = students.map(s => s.id === updatedStudent.id ? updatedStudent : s);
      setStudents(updatedList);
      localStorage.setItem('libraryStudents', JSON.stringify(updatedList));
      await logActivity('Edited Profile', `Modified details for ${updatedStudent.name}.`);
      toast.success("Updated successfully!");
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen space-y-6 relative">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Students</h1>
          <p className="text-sm text-slate-500 mt-1">Manage active subscriptions</p>
        </div>
        {expiredStudents.length > 0 && (
          <button onClick={() => setShowSweepModal(true)} className="flex items-center gap-2 bg-orange-50 text-orange-600 hover:bg-orange-600 hover:text-white px-4 py-2 rounded-xl font-bold text-sm">
            <Trash2 size={16} /> Clean {expiredStudents.length} Expired
          </button>
        )}
      </div>

      <StudentDirectory 
        students={students} 
        onDeleteStudent={triggerDelete} 
        onRenewStudent={(student) => setRenewingStudent(student)} 
        onShowReceipt={(student) => {
          const matchedRoom = rooms.find(r => Number(student.seatNumber) >= r.startSeat && Number(student.seatNumber) <= r.endSeat);
          setReceiptStudent({ ...student, roomName: matchedRoom ? matchedRoom.name : '' });
        }} 
        onEditStudent={(student) => setEditingStudent(student)} 
        libraryName={libraryName} 
      />

      <SweepModal isOpen={showSweepModal} onClose={() => setShowSweepModal(false)} expiredCount={expiredStudents.length} onConfirm={handleSweepExpired} />
      <DeleteStudentModal isOpen={!!studentToDelete} onClose={() => setStudentToDelete(null)} student={studentToDelete} onConfirm={executeDelete} />
      
      {editingStudent && (
        <EditStudentModal isOpen={!!editingStudent} onClose={() => setEditingStudent(null)} student={editingStudent} students={students} validRooms={rooms} onSave={handleSaveEdit} />
      )}

      {renewingStudent && (
        <RenewModal student={renewingStudent} onClose={() => setRenewingStudent(null)} onSuccess={refreshData} />
      )}

      {receiptStudent && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center print:hidden">
              <h3 className="font-bold text-slate-800">Payment Receipt</h3>
              <div className="flex gap-3">
                <button onClick={() => (window as any).electronAPI.downloadReceipt()} className="bg-[#2563EB] text-white px-5 py-2 rounded-lg text-sm font-bold shadow-sm">
                  <Printer size={16} className="inline mr-2" /> Download PDF
                </button>
                <button onClick={() => setReceiptStudent(null)} className="p-2 text-slate-400 hover:text-slate-600"><X size={20} /></button>
              </div>
            </div>

            <div id="receipt-content" className="p-10 bg-white">
              
              {/* ⚡ LOGO REMOVED, CLEAN TEXT ADDED BACK */}
              <div className="flex flex-col items-center text-center mb-8">
                <h2 className="text-3xl font-black text-slate-800 tracking-tight">{libraryName}</h2>
                <p className="text-slate-500 font-medium mt-1">Premium Study Hall & Library</p>
              </div>
              
              <div className="flex justify-between items-end border-b-2 border-slate-100 pb-6 mb-6 text-sm">
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase mb-1">Billed To</p>
                  <h4 className="font-bold text-slate-800 text-xl">{receiptStudent.name}</h4>
                  <p className="text-slate-600">{receiptStudent.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 font-bold uppercase mb-1">Date Issued</p>
                  <p className="font-bold text-slate-800">{receiptStudent.joinDate ? new Date(receiptStudent.joinDate).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')}</p>
                </div>
              </div>

              <table className="w-full mb-6 text-sm">
                <thead><tr className="border-b-2 border-slate-800 text-left"><th className="py-3">Description</th><th className="py-3 text-right">Amount</th></tr></thead>
                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="py-5">
                      <div className="font-bold text-base">Library Seat Subscription</div>
                      <div className="text-slate-500">Seat: {receiptStudent.roomName ? `${receiptStudent.roomName} - ` : ''}#{receiptStudent.seatNumber}</div>
                      <div className="text-slate-500">Duration: {receiptStudent.duration || '1'} {receiptStudent.planType === 'Daily' ? 'Days' : 'Months'}</div>
                    </td>
                    <td className="py-5 text-right font-bold text-lg align-top">₹ {Number(receiptStudent.totalFees || 0).toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>

              <div className="bg-slate-50 p-5 rounded-xl border border-slate-100 space-y-3">
                <div className="flex justify-between text-slate-600 font-medium"><span>Total Fee</span><span>₹ {Number(receiptStudent.totalFees || 0).toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between text-emerald-600 font-bold"><span>Amount Paid</span><span>- ₹ {Number(receiptStudent.amountPaid ?? receiptStudent.amount ?? 0).toLocaleString('en-IN')}</span></div>
                {Number(receiptStudent.balanceDue || 0) > 0 ? (
                  <div className="flex justify-between text-red-600 font-black pt-3 border-t border-slate-200 text-lg"><span>Pending Balance</span><span>₹ {Number(receiptStudent.balanceDue).toLocaleString('en-IN')}</span></div>
                ) : (
                  <div className="flex justify-between text-slate-800 font-black pt-3 border-t border-slate-200 text-lg"><span>Balance</span><span className="text-emerald-500">FULLY PAID</span></div>
                )}
              </div>

              {/* ⚡ NEW ZENCORE FOOTER */}
              <div className="mt-10 text-center">
                <p className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">
                  Built by ZenCore
                </p>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}