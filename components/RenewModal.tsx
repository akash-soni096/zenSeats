"use client"
import { useEffect } from 'react';
import { X, CalendarPlus } from 'lucide-react';
import { SavedStudent } from '@/types';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import { logTransaction, getExpirationDate, logActivity } from '@/utils/helpers';

interface RenewModalProps {
  student: SavedStudent;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RenewModal({ student, onClose, onSuccess }: RenewModalProps) {

  const getDefaultStartDate = () => {
    const expiry = getExpirationDate(student);
    expiry.setDate(expiry.getDate() + 1);
    return expiry.toISOString().split('T')[0];
  };

  const formSchema = z.object({
    planType: z.enum(['Daily', 'Monthly']),
    joinDate: z.string().min(1, "Required."), 
    duration: z.string().min(1, "Required.").refine(val => Number(val) > 0, "Must be > 0"),
    totalFees: z.string().min(1, "Required.").refine(val => Number(val) >= 0, "Cannot be negative."), // ⚡ ADDED
    amountPaid: z.string().min(1, "Required.").refine(val => Number(val) >= 0, "Cannot be negative.") // ⚡ ADDED
  }).superRefine((data, ctx) => {
    if (Number(data.amountPaid) > Number(data.totalFees)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Amount paid exceeds total fee!", path: ["amountPaid"] });
    }
  });

  type ValidationSchema = z.infer<typeof formSchema>;

  const { register, handleSubmit, formState: { errors }, reset, control } = useForm<ValidationSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      planType: student.planType || 'Monthly',
      joinDate: getDefaultStartDate(), 
      duration: student.duration?.toString() || student.durationMonths?.toString() || '1',
      totalFees: '',
      amountPaid: ''
    }
  });

  const selectedPlanType = useWatch({ control, name: 'planType' });

  const onSubmit = async (data: ValidationSchema) => {
    try {
      const total = Number(data.totalFees);
      const paid = Number(data.amountPaid);
      const calculatedBalance = total - paid < 0 ? 0 : total - paid;

      // 1. Snapshot the CURRENT active plan before we overwrite it
      const oldRecord = {
        joinDate: student.joinDate,
        amount: student.amountPaid || student.amount,
        totalFees: student.totalFees,
        duration: student.duration || student.durationMonths || '1'
      };

      // 2. Build the updated student object
      const updatedStudent: SavedStudent = {
        ...student,
        planType: data.planType,
        joinDate: data.joinDate,
        duration: data.duration, 
        totalFees: total,        // ⚡ FIX: Saves the new total
        amountPaid: paid,        // ⚡ FIX: Saves the new paid amount
        balanceDue: calculatedBalance, // ⚡ FIX: Saves the new balance
        paymentHistory: [...(student.paymentHistory || []), oldRecord as any] // ⚡ Safely pushes old record to vault
      };

      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        await (window as any).electronAPI.updateStudent(updatedStudent);
        await logTransaction(student.id, student.name, paid, 'Renewal');
      } else {
        const savedStudents = localStorage.getItem('libraryStudents');
        let allStudents: SavedStudent[] = savedStudents ? JSON.parse(savedStudents) : [];
        allStudents = allStudents.map(s => s.id === student.id ? updatedStudent : s);
        localStorage.setItem('libraryStudents', JSON.stringify(allStudents));
        await logTransaction(student.id, student.name, paid, 'Renewal');
      }

      await logActivity('Subscription Renewed', `Renewed ${student.name} for ${data.duration} ${data.planType === 'Daily' ? 'Days' : 'Months'}.`);

      toast.success(`${student.name}'s subscription renewed successfully!`);
      onSuccess(); 
      onClose(); 

    } catch (error) {
      console.error(error);
      toast.error("Failed to renew student. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <CalendarPlus size={20} className="text-[#2563EB]" /> Renew Subscription
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">

          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6 text-sm">
            <p className="text-blue-800 font-medium">Renewing <span className="font-bold">{student.name}</span></p>
            <p className="text-blue-600 mt-1">Seat {student.seatNumber} • {student.slot}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">New Start Date</label>
              <input type="date" {...register('joinDate')}
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none text-slate-700 ${errors.joinDate ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Plan Type</label>
              <select {...register('planType')} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily Pass</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Duration ({selectedPlanType === 'Daily' ? 'Days' : 'Months'})
              </label>
              <input type="text" inputMode="numeric"
                {...register('duration', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })}
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.duration ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            </div>

            {/* ⚡ ADDED PROPER ACCOUNTING FIELDS TO RENEWAL */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Total Fee (₹)</label>
              <input type="text" inputMode="numeric"
                {...register('totalFees', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })}
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.totalFees ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Amount Paid (₹)</label>
              <input type="text" inputMode="numeric"
                {...register('amountPaid', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })}
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.amountPaid ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            </div>
            {errors.amountPaid && <p className="text-red-500 text-xs font-bold col-span-2">{errors.amountPaid.message}</p>}
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-6">
            <button type="button" onClick={onClose} className="px-5 py-2 text-slate-600 hover:bg-slate-100 font-bold rounded-xl transition-colors">
              Cancel
            </button>
            <button type="submit" className="bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-xl transition-colors shadow-sm">
              Confirm Renewal
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}