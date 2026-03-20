"use client"
import { useState, useEffect } from 'react';
import { X, AlertTriangle, IndianRupee, Trash2, CheckCircle2 } from 'lucide-react';
import { SavedStudent } from '@/types';

interface DeleteStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: SavedStudent | null;
  onConfirm: (keepRevenue: boolean) => void;
}

export default function DeleteStudentModal({ isOpen, onClose, student, onConfirm }: DeleteStudentModalProps) {
  // Step 1: Confirm Deletion. Step 2: Handle Revenue
  const [step, setStep] = useState<1 | 2>(1);

  // Reset to step 1 whenever the modal opens
  useEffect(() => {
    if (isOpen) setStep(1);
  }, [isOpen]);

  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="text-lg font-bold text-slate-800">
            {step === 1 ? 'Remove Student' : 'Handle Accounting'}
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* STEP 1: DELETION WARNING */}
        {step === 1 && (
          <div className="p-6">
            <div className="flex justify-center mb-4">
              <div className="bg-red-100 p-4 rounded-full text-red-600">
                <AlertTriangle size={32} />
              </div>
            </div>
            <h3 className="text-center text-xl font-bold text-slate-800 mb-2">Are you absolutely sure?</h3>
            <p className="text-center text-slate-500 mb-6 leading-relaxed">
              You are about to remove <span className="font-bold text-slate-800">{student.name}</span>. 
              This will permanently free up Seat {student.seatNumber}.
            </p>
            
            <div className="flex gap-3">
              <button 
                onClick={onClose}
                className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => setStep(2)}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                Yes, Remove Student
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: REVENUE DECISION */}
        {step === 2 && (
          <div className="p-6">
            <div className="flex justify-center mb-4">
              <div className="bg-blue-100 p-4 rounded-full text-blue-600">
                <IndianRupee size={32} />
              </div>
            </div>
            <h3 className="text-center text-xl font-bold text-slate-800 mb-2">What about their payments?</h3>
            <p className="text-center text-slate-500 mb-6 leading-relaxed">
              Do you want to keep {student.name}'s past payments in your permanent revenue records, or void them?
            </p>
            
            <div className="space-y-3">
              <button 
                onClick={() => onConfirm(true)} // keepRevenue = true
                className="w-full px-4 py-4 border-2 border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl transition-colors flex items-center justify-between"
              >
                <div className="flex flex-col items-start text-left">
                  <span className="flex items-center gap-2"><CheckCircle2 size={18}/> Keep Revenue</span>
                  <span className="text-xs font-medium opacity-80 mt-1">Best for normal student departures</span>
                </div>
              </button>

              <button 
                onClick={() => onConfirm(false)} // keepRevenue = false
                className="w-full px-4 py-4 border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-red-600 font-bold rounded-xl transition-colors flex items-center justify-between"
              >
                <div className="flex flex-col items-start text-left">
                  <span className="flex items-center gap-2"><Trash2 size={18}/> Deduct / Void Revenue</span>
                  <span className="text-xs font-medium opacity-80 mt-1 text-slate-500 group-hover:text-red-400">Best for immediate refunds</span>
                </div>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}