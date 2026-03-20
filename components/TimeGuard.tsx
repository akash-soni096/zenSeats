"use client"
import { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function TimeGuard() {
  const [isClockWrong, setIsClockWrong] = useState(false);

  useEffect(() => {
    const verifySystemTime = async () => {
      const localTime = new Date().getTime();

      // ⚡ 1. OFFLINE CHECK: Did time go backwards? (e.g., Dead CMOS Battery)
      const lastKnownTime = Number(localStorage.getItem('scholar_last_time')) || 0;
      
      // If current time is older than the last time the app was opened...
      if (localTime < lastKnownTime) {
        setIsClockWrong(true);
        return; // Stop checking, we know it's broken
      }

      // Update the "Last Known Good Time" to right now
      localStorage.setItem('scholar_last_time', localTime.toString());

      // ⚡ 2. ONLINE CHECK: Is the clock stuck in the future or past?
      try {
        // Fetch real-world time based on their IP address
        const response = await fetch('https://worldtimeapi.org/api/ip');
        const data = await response.json();
        const realTime = new Date(data.datetime).getTime();

        // 86,400,000 ms = 24 Hours. If the local clock is off by more than a day:
        if (Math.abs(realTime - localTime) > 86400000) {
          setIsClockWrong(true);
        }
      } catch (error) {
        // If they have no internet, the fetch fails silently. 
        // We just rely on the Offline Check we did in Step 1.
        console.log("Running offline. Skipped internet time check.");
      }
    };

    verifySystemTime();
  }, []);

  // If the clock is fine, render absolutely nothing.
  if (!isClockWrong) return null;

  // If the clock is broken, render the warning banner!
  return (
    <div className="bg-red-600 text-white px-6 py-3 flex flex-col md:flex-row items-center justify-center gap-4 shadow-md w-full relative z-[100]">
      <div className="flex items-center gap-3">
        <AlertTriangle size={24} className="animate-pulse shrink-0" />
        <p className="text-sm md:text-base font-bold text-center md:text-left">
          CRITICAL ERROR: Your computer's Date & Time is incorrect! Expiration tracking will fail. Please update your Windows/Mac clock immediately.
        </p>
      </div>
      
      {/* ⚡ THE FIX: The escape hatch for the CMOS battery trap */}
      <button 
        onClick={() => {
          localStorage.removeItem('scholar_last_time');
          window.location.reload();
        }}
        className="px-4 py-1.5 bg-red-800 hover:bg-red-900 text-white font-bold rounded-lg text-xs md:text-sm transition-colors shrink-0 border border-red-500 shadow-sm"
      >
        Force Resync (Admin Override)
      </button>
    </div>
  );
}