"use client"
import toast from 'react-hot-toast';
import { Room, StudentFormData, SavedStudent } from '@/types';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { logActivity } from '@/utils/helpers'; // ⚡ ADDED LOG IMPORT

interface QuickAddStudentProps {
  onAddStudent: (data: StudentFormData & { id?: number }) => void;
  students: SavedStudent[]; 
  validRooms: Room[]; 
}

export default function QuickAddStudent({ onAddStudent, students, validRooms }: QuickAddStudentProps) {
  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const formSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters."),
    phone: z.string().regex(/^\d{10}$/, "Phone number must be exactly 10 digits."),
    seatNumber: z.string().min(1, "Required.").refine(val => Number(val) > 0, "Must be positive."),
    slot: z.enum(['Morning', 'Evening', 'Full Day']),
    planType: z.enum(['Daily', 'Monthly']), 
    joinDate: z.string().min(1, "Required."),
    duration: z.string().min(1, "Required.").refine(val => Number(val) > 0, "Must be > 0"), 
    totalFees: z.string().min(1, "Required.").refine(val => Number(val) >= 0, "Cannot be negative."),
    amount: z.string().min(1, "Required.").refine(val => Number(val) >= 0, "Cannot be negative.")    
  }).superRefine((data, ctx) => {
    const seatNum = Number(data.seatNumber);

    if (validRooms.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Create a Room first!", path: ["seatNumber"] });
      return; 
    }

    const seatExists = validRooms.some(room => seatNum >= room.startSeat && seatNum <= room.endSeat);
    if (!seatExists) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Seat ${seatNum} doesn't exist in any room!`, path: ["seatNumber"] });
      return;
    }

    const conflictingStudent = students.find(s => {
      if (Number(s.seatNumber) !== seatNum) return false;
      const shiftOverlap = s.slot === 'Full Day' || data.slot === 'Full Day' || s.slot === data.slot;            
      return shiftOverlap; 
    });

    if (conflictingStudent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Collision! Seat ${seatNum} is already booked for ${conflictingStudent.slot}.`,
        path: ["seatNumber"]
      });
    }

    if (Number(data.amount) > Number(data.totalFees)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Amount paid exceeds total fee!", path: ["amount"] });
    }
  });

  type ValidationSchema = z.infer<typeof formSchema>;

  const { register, handleSubmit, formState: { errors }, reset, control } = useForm<ValidationSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '', phone: '', seatNumber: '', slot: 'Morning', 
      planType: 'Monthly', joinDate: getTodayDate(), duration: '1', totalFees: '', amount: ''
    }
  });

  const selectedPlanType = useWatch({ control, name: 'planType' });
  const watchedTotalFees = useWatch({ control, name: 'totalFees' });
  const watchedAmountPaid = useWatch({ control, name: 'amount' });
  
  const total = Number(watchedTotalFees || 0);
  const paid = Number(watchedAmountPaid || 0);
  const calculatedBalance = total - paid;
  const isOverpaid = calculatedBalance < 0; 

  const onSubmit = async (data: ValidationSchema) => {
    let finalData: any = {
      ...data,
      balanceDue: isOverpaid ? 0 : calculatedBalance
    };

    try {
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        const newDbId = await (window as any).electronAPI.addStudent(finalData);
        finalData.id = newDbId; 
      }

      onAddStudent(finalData); 
      
      // ⚡ ACTIVITY LOG RECORDED HERE
      await logActivity('New Registration', `Assigned ${finalData.name} to Seat ${finalData.seatNumber} (${finalData.slot})`);
      
      reset({ 
        name: '', phone: '', seatNumber: '', slot: 'Morning', 
        planType: 'Monthly', joinDate: getTodayDate(), duration: '1', totalFees: '', amount: '' 
      }); 

    } catch (error) {
      toast.error("Failed to save to database. Please check connection.");
      console.error(error);
    }
  };

  const onError = () => toast.error("Please fix the errors in the form.");

  return (
    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm h-full">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-800">Quick Add Student</h2>
        <p className="text-sm text-slate-500 mt-1">Register walk-ins or monthly members.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit, onError)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
            <input type="text" placeholder="e.g. Rahul Sharma" {...register('name')}
              className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.name ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            {errors.name && <p className="text-red-500 text-xs font-bold mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Phone Number</label>
            <input type="text" inputMode="numeric" placeholder="10-digit number" maxLength={10} 
              {...register('phone', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })}
              className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.phone ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            {errors.phone && <p className="text-red-500 text-xs font-bold mt-1">{errors.phone.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Seat No.</label>
              <input type="text" inputMode="numeric" placeholder="e.g. 12" 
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
              <input type="text" inputMode="numeric" placeholder={selectedPlanType === 'Daily' ? "e.g. 5" : "e.g. 3"} 
                {...register('duration', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })} 
                className={`w-full px-4 py-2 bg-slate-50 border rounded-xl focus:ring-2 outline-none ${errors.duration ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'}`} />
            </div>
          </div>

          <div className="md:col-span-2 bg-slate-50 p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">Total Fee (₹)</label>
              <input type="text" inputMode="numeric" placeholder="e.g. 1500" 
                {...register('totalFees', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })} 
                className={`w-full px-4 py-2 bg-white border rounded-xl focus:ring-2 outline-none ${errors.totalFees ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-blue-500'}`} />
            </div>
            
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">Amount Paid Today (₹)</label>
              <input type="text" inputMode="numeric" placeholder="e.g. 1000" 
                {...register('amount', { onChange: (e) => e.target.value = e.target.value.replace(/\D/g, '') })} 
                className={`w-full px-4 py-2 bg-white border rounded-xl focus:ring-2 outline-none ${errors.amount ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-blue-500'}`} />
                {errors.amount && <p className="text-red-500 text-xs font-bold mt-1">{errors.amount.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">Pending Balance</label>
              <div className={`w-full px-4 py-2 rounded-xl font-black border flex items-center justify-between ${
                isOverpaid ? 'bg-orange-100 text-orange-700 border-orange-300' : 
                calculatedBalance > 0 ? 'bg-red-100 text-red-700 border-red-200' : 
                'bg-emerald-100 text-emerald-700 border-emerald-200'
              }`}>
                <span>{isOverpaid ? 'OVERPAID' : '₹'}</span>
                <span>{isOverpaid ? `+${Math.abs(calculatedBalance)}` : calculatedBalance}</span>
              </div>
            </div>
          </div>
          
          {errors.seatNumber && <p className="text-red-500 text-sm font-bold md:col-span-2">{errors.seatNumber.message}</p>}
        </div>

        <div className="pt-6 border-t border-slate-100 flex justify-end">
          <button type="submit" className="bg-[#2563EB] hover:bg-blue-700 text-white font-semibold py-2.5 px-8 rounded-xl transition-colors shadow-sm">
            Save & Assign Seat
          </button>
        </div>
      </form>
    </div>
  );
}