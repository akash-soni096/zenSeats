// 1. Define the specific Time Slots allowed in the system
export type TimeSlot = 'Morning' | 'Evening' | 'Full Day';

// 2. Define the Plan Type for Daily vs Monthly passes
export type PlanType = 'Daily' | 'Monthly';

// 3. Base form data for a student (What comes directly from the HTML Form)
export interface StudentFormData {
  name: string;
  phone: string;
  seatNumber: string | number;
  slot: TimeSlot;
  planType: PlanType; 
  joinDate: string;
  duration: string;   // Flexible integer (days or months)
  amount: string;     // Amount paid today
  totalFees?: string; // Total cost of the seat
  balanceDue?: number; // Calculated pending amount
  roomName?: string;  // Optional field to support Google Sheets CSV Exports
}

// 4. Historical payment record used in the "Payment Vault"
export interface PaymentRecord {
  joinDate: string;
  amount: string | number;
  planType: PlanType; 
  duration: string | number;   
}

// 5. The complete Student object saved in localStorage (What lives in the DB)
// ⚡ THE FIX: We added 'balanceDue' to the Omit list so we can override it below safely!
export interface SavedStudent extends Omit<StudentFormData, 'totalFees' | 'balanceDue'> {
  id: number;
  paymentHistory?: PaymentRecord[];
  durationMonths?: string; // Kept as optional so old local storage data doesn't break!
  
  // ⚡ Explicitly adding all SQLite columns so TypeScript stops complaining
  totalFees?: number | string; 
  balanceDue?: number | string; 
  amountPaid?: number | string;
  status?: string;
}

// 6. The Room definition used in the Seat Map and Dashboard
export interface Room {
  id: string;
  name: string;
  capacity: number;
  startSeat: number;
  endSeat: number;
}

// 7. Permanent Ledger Record (Survives Student Deletion)
export interface TransactionRecord {
  id: string;
  studentId: number; 
  studentName: string; // Saved directly so we know who it was even if they are deleted!
  amount: number;
  date: string;
  type: 'New Join' | 'Renewal' | 'Refund';
}