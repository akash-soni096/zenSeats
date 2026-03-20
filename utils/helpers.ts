import { SavedStudent, TransactionRecord } from '@/types';

// 1. THE SMART DATE CALCULATOR (Fixes the Jan 31st -> March 3rd bug & Midnight Ghost Expiry)
export const calculateSafeExpiryDate = (joinDateString: string, durationValue: number, planType: string): Date => {
  const date = new Date(joinDateString);
  
  if (planType === 'Daily') {
    date.setDate(date.getDate() + durationValue);
  } else {
    const expectedMonth = date.getMonth() + durationValue;
    date.setMonth(expectedMonth);

    // Did JavaScript overflow into the next month? (e.g., Feb 31 -> March 3)
    if (date.getMonth() !== expectedMonth % 12) {
      date.setDate(0); // Force it back to the last day of the correct month
    }
  }

  // ⚡ THE MIDNIGHT GHOST FIX ⚡
  date.setHours(23, 59, 59, 999);

  return date;
};

// 2. CENTRAL EXPIRATION FETCHER
export const getExpirationDate = (student: SavedStudent): Date => {
  if (!student.joinDate) return new Date(); // Safety fallback
  
  const durationValue = Number(student.duration || student.durationMonths || 1);
  const plan = student.planType || 'Monthly';
  
  return calculateSafeExpiryDate(student.joinDate, durationValue, plan);
};

// 3. EXPIRATION WARNING LOGIC
export const isExpiringSoon = (student: SavedStudent, daysThreshold: number = 5): boolean => {
  if (!student.joinDate) return false;
  
  const expiryDate = getExpirationDate(student);
  const today = new Date();
  
  today.setHours(0, 0, 0, 0); 
  const expiryMidnight = new Date(expiryDate);
  expiryMidnight.setHours(0, 0, 0, 0);
  
  const diffTime = expiryMidnight.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays <= daysThreshold && diffDays >= 0;
};

// 4. WHATSAPP LINK GENERATOR
export const generateWhatsAppLink = (phone: string, message: string): string => {
  const formattedPhone = phone.length === 10 ? `91${phone}` : phone.replace(/\D/g, '');
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
};

// 5. RECEIPT MESSAGE TEMPLATE 
export const getReceiptMessage = (student: SavedStudent, libraryName: string = "Scholar Canvas"): string => {
  const endDate = getExpirationDate(student);
  const formattedDate = endDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  
  return `Hi ${student.name},\n\nYour subscription for Seat ${student.seatNumber} (${student.slot || 'Full Day'}) is confirmed! ✅\n\nAmount Paid: ₹${student.amountPaid ?? student.amount ?? 0}\nExpires on: ${formattedDate}\n\nThank you,\n${libraryName}`;
};

// 6. REMINDER MESSAGE TEMPLATE
export const getReminderMessage = (student: SavedStudent, libraryName: string = "Scholar Canvas"): string => {
  const endDate = getExpirationDate(student);
  const formattedDate = endDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  
  return `Hi ${student.name},\n\nFriendly reminder that your subscription for Seat ${student.seatNumber} at ${libraryName} expires on ${formattedDate}. ⏳\n\nPlease renew soon to keep your seat reserved!\n\nThank you,\n${libraryName}`;
};

// 7. PERMANENT LEDGER LOGGER 
export const logTransaction = async (studentId: number, studentName: string, amount: number, type: 'New Join' | 'Renewal' | 'Refund') => {
  const newTransaction: TransactionRecord = {
    id: crypto.randomUUID(), // ⚡ FIX: Millisecond-proof UUID guarantees no SQLite collisions
    studentId,
    studentName,
    amount: Number(amount),
    date: new Date().toISOString(), 
    type
  };

  if (typeof window !== 'undefined' && (window as any).electronAPI) {
    try {
      await (window as any).electronAPI.addTransaction(newTransaction);
    } catch (error) {
      console.error("🔴 Failed to log transaction to SQLite:", error);
    }
  } else {
    const savedLedger = localStorage.getItem('libraryTransactions');
    const ledger: TransactionRecord[] = savedLedger ? JSON.parse(savedLedger) : [];
    ledger.push(newTransaction);
    localStorage.setItem('libraryTransactions', JSON.stringify(ledger));
  }
};

// 8. DEADWEIGHT CHECKER
export const isExpired = (student: SavedStudent): boolean => {
  if (!student.joinDate) return false;
  
  const expiryDate = getExpirationDate(student);
  const now = new Date();
  
  return expiryDate.getTime() < now.getTime(); 
};

// 9. SYSTEM ACTIVITY LOGGER
export const logActivity = async (action: string, details: string) => {
  const role = typeof window !== 'undefined' ? localStorage.getItem('scholar_role') || 'System' : 'System';
  
  const newLog = {
    id: crypto.randomUUID(), // ⚡ FIX: Millisecond-proof UUID guarantees no SQLite collisions
    timestamp: new Date().toISOString(),
    role: role.charAt(0).toUpperCase() + role.slice(1), 
    action,
    details
  };

  if (typeof window !== 'undefined' && (window as any).electronAPI) {
    try {
      await (window as any).electronAPI.addLog(newLog);
    } catch (error) {
      console.error("Failed to write to activity log:", error);
    }
  } else {
    const savedLogs = localStorage.getItem('libraryLogs');
    const logs = savedLogs ? JSON.parse(savedLogs) : [];
    logs.unshift(newLog); 
    localStorage.setItem('libraryLogs', JSON.stringify(logs.slice(0, 100))); 
  }
};