"use client"
import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';
import { Room, SavedStudent } from '@/types';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

interface EditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: SavedStudent | null;
  students: SavedStudent[];
  validRooms: Room[];
  onSave: (updatedStudent: SavedStudent) => void;
}

export default function EditStudentModal({ isOpen, onClose, student, students, validRooms, onSave }: EditStudentModalProps) {
  
  const formSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters."),
    phone: z.string().regex(/^\d{10}$/, "Phone number must be exactly 10 digits."),
    seatNumber: z.string().min(1, "Required.").refine(val => Number(val) > 0, "Must be positive."),
    slot: z.enum(['Morning', 'Evening', 'Full Day']),
    planType: z.enum(['Daily', 'Monthly']),
    joinDate: z.string().min(1, "Required."),
    duration: z.string().min(1, "Required.").refine(val => Number(val) > 0, "Must be > 0"),
    totalFees: z.string().min(1, "Required.").refine(val => Number(val) >= 0, "Cannot be negative."),
    amountPaid: z.string().min(1, "Required.").refine(val => Number(val) >= 0, "Cannot be negative.") 
  }).superRefine((data, ctx) => {
    if (!student) return;

    const seatNum = Number(data.seatNumber);

    const isPhoneTaken = students.some(s => s.phone === data.phone && s.id !== student.id);
    if (isPhoneTaken) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "This phone number belongs to another student!", path: ["phone"] });
      return;
    }

    if (validRooms.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "No rooms exist!", path: ["seatNumber"] });
      return;
    }
    const seatExists = validRooms.some(room => seatNum >= room.startSeat && seatNum <= room.endSeat);
    if (!seatExists) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Seat ${seatNum} doesn't exist!`, path: ["seatNumber"] });
      return;
    }

    const conflictingStudent = students.find(s => {
      if (s.id === student.id) return false; 
      if (Number(s.seatNumber) !== seatNum) return false;

      return (
        s.slot === 'Full Day' || 
        data.slot === 'Full Day' || 
        s.slot === data.slot
      );
    });

    if (conflictingStudent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Collision! Seat ${seatNum} is booked for ${conflictingStudent.slot}.`,
        path: ["seatNumber"]
      });
    }

    if (Number(data.amountPaid) > Number(data.totalFees)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Amount paid exceeds total fee!", path: ["amountPaid"] });
    }
  });

  type ValidationSchema = z.infer<typeof formSchema>;

  const { register, handleSubmit, formState: { errors }, reset, control } = useForm<ValidationSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '', phone: '', seatNumber: '', slot: 'Morning', 
      planType: 'Monthly', joinDate: '', duration: '1', totalFees: '', amountPaid: ''
    }
  });

  const selectedPlanType = useWatch({ control, name: 'planType' });

  useEffect(() => {
    if (student && isOpen) {
      reset({
        name: student.name,
        phone: student.phone,
        seatNumber: student.seatNumber.toString(),
        slot: student.slot,
        planType: student.planType || 'Monthly',
        joinDate: student.joinDate,
        duration: student.duration?.toString() || student.durationMonths?.toString() || '1',
        totalFees: (student.totalFees || 0).toString(), 
        amountPaid: (student.amountPaid ?? student.amount ?? 0).toString() 
      });
    }
  }, [student, isOpen, reset]);

  const onSubmit = (data: ValidationSchema) => {
    if (!student) return;
    
    const total = Number(data.totalFees);
    const paid = Number(data.amountPaid);
    const calculatedBalance = total - paid < 0 ? 0 : total - paid;

    const updatedStudent: SavedStudent = {
      ...student,
      ...data,
      totalFees: total,
      amountPaid: paid,
      balanceDue: calculatedBalance,
      amount: paid.toString() // ⚡ FIXED
    };

    onSave(updatedStudent);
    onClose();
  };

  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="text-lg font-bold text-slate-800">Edit Student Details</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
              <input type="text" {...register('name')}
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.name ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
              {errors.name && <p className="text-red-500 text-xs font-bold mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Phone Number</label>
              <input type="text" inputMode="numeric" maxLength={10} 
                {...register('phone', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })}
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.phone ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
              {errors.phone && <p className="text-red-500 text-xs font-bold mt-1">{errors.phone.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Seat No.</label>
                <input type="text" inputMode="numeric"
                  {...register('seatNumber', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })} 
                  className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.seatNumber ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Shift Slot</label>
                <select {...register('slot')} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Full Day">Full Day</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Joining Date</label>
              <input type="date" {...register('joinDate')}
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none text-slate-700 ${errors.joinDate ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            </div>
            
            <div className="grid grid-cols-2 gap-4 md:col-span-2">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Plan Type</label>
                <select {...register('planType')} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="Monthly">Monthly</option>
                  <option value="Daily">Daily Pass</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Duration ({selectedPlanType === 'Daily' ? 'Days' : 'Months'})
                </label>
                <input type="text" inputMode="numeric"
                  {...register('duration', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })} 
                  className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.duration ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">Total Fee (₹)</label>
                <input type="text" inputMode="numeric"
                  {...register('totalFees', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })} 
                  className={`w-full px-4 py-2 bg-white border rounded-xl focus:ring-2 outline-none ${errors.totalFees ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-blue-500'}`} />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">Amount Paid (₹)</label>
                <input type="text" inputMode="numeric"
                  {...register('amountPaid', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })} 
                  className={`w-full px-4 py-2 bg-white border rounded-xl focus:ring-2 outline-none ${errors.amountPaid ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-blue-500'}`} />
              </div>
              {errors.amountPaid && <p className="text-red-500 text-sm font-bold md:col-span-2 mt-1">{errors.amountPaid.message}</p>}
            </div>
            
            {errors.seatNumber && <p className="text-red-500 text-sm font-bold md:col-span-2">{errors.seatNumber.message}</p>}
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-5 py-2 text-slate-600 hover:bg-slate-100 font-bold rounded-xl transition-colors">
              Cancel
            </button>
            <button type="submit" className="bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-xl transition-colors shadow-sm">
              Save Changes
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}