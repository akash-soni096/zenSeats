"use client"
import React, { useState } from 'react';
import { SavedStudent } from '@/types'; 
import { isExpiringSoon, isExpired } from '@/utils/helpers'; 
import { X, User, Phone, Calendar, Clock } from 'lucide-react'; 

type SeatStatus = 'available' | 'occupied' | 'morning-only' | 'evening-only';

interface SeatMapProps {
  roomName: string;
  totalSeats: number;
  startSeat: number;
  endSeat: number; 
  students: SavedStudent[];
}

const statusColors: Record<SeatStatus, string> = {
  'available': 'bg-[#5EEAD4] text-teal-900 shadow-sm hover:scale-105',    
  'occupied': 'bg-[#FA5A5A] text-white shadow-sm hover:scale-105',        
  'morning-only': 'bg-blue-500 text-white shadow-sm hover:scale-105',     
  'evening-only': 'bg-purple-500 text-white shadow-sm hover:scale-105',   
};

export default function SeatMap({ roomName, totalSeats, startSeat, endSeat, students }: SeatMapProps) {
  const [selectedSeatId, setSelectedSeatId] = useState<number | null>(null);

  const seats = Array.from({ length: totalSeats }, (_, i) => {
    const seatId = startSeat + i;
    
    const studentsInSeat = students.filter(s => Number(s.seatNumber) === seatId && !isExpired(s));
    
    let status: SeatStatus = 'available';
    let isExpiring = false;

    if (studentsInSeat.length > 0) {
      // ⚡ FIX: Changed from 2 to 3 to perfectly match the Dashboard and Directory!
      isExpiring = studentsInSeat.some(s => isExpiringSoon(s, 3));
      
      const hasFullDay = studentsInSeat.some(s => s.slot === 'Full Day');
      const hasMorning = studentsInSeat.some(s => s.slot === 'Morning');
      const hasEvening = studentsInSeat.some(s => s.slot === 'Evening');

      if (hasFullDay || (hasMorning && hasEvening)) {
        status = 'occupied'; 
      } else if (hasMorning) {
        status = 'morning-only'; 
      } else if (hasEvening) {
        status = 'evening-only'; 
      }
    }

    return {
      id: seatId,
      status,
      isExpiring, 
      occupants: studentsInSeat 
    };
  });

  const selectedSeatData = selectedSeatId !== null ? seats.find(s => s.id === selectedSeatId) : null;

  return (
    <div className="bg-white rounded-2xl p-8 border border-slate-100 h-full shadow-sm relative">
      
      {/* HEADER */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-800">{roomName}</h2>
        <p className="text-sm text-slate-500 mt-1">
          {totalSeats} Seats (Seats {startSeat} to {endSeat})
        </p>
      </div>

      {/* HEATMAP LEGEND */}
      <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-600 mb-8 bg-slate-50 p-4 rounded-xl border border-slate-100">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#5EEAD4]"></span> Available
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#FA5A5A]"></span> Full Day Booked
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-blue-500"></span> Morning Booked <span className="font-normal text-slate-400">(Evening Free)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-purple-500"></span> Evening Booked <span className="font-normal text-slate-400">(Morning Free)</span>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <span className="w-3 h-3 rounded-full bg-orange-500 animate-pulse border border-white ring-1 ring-orange-200"></span> Expiring Soon
        </div>
      </div>

      {/* SEAT GRID */}
      <div className="flex flex-wrap gap-2 sm:gap-3">
        {seats.map((seat) => {
          const isSelected = selectedSeatId === seat.id;
          return (
            <button
              key={seat.id}
              onClick={() => setSelectedSeatId(seat.id)}
              className={`
                relative h-10 w-10 sm:h-11 sm:w-11 rounded-lg flex items-center justify-center text-xs sm:text-sm font-bold transition-all shrink-0
                ${statusColors[seat.status]}
                ${isSelected ? 'ring-4 ring-blue-200 ring-offset-2 scale-110 z-10' : ''}
              `}
            >
              {seat.id.toString().padStart(2, '0')}
              
              {seat.isExpiring && (
                <span 
                  className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-orange-500 rounded-full animate-pulse border-2 border-white shadow-sm"
                  title="A subscription on this seat is expiring soon!"
                ></span>
              )}
            </button>
          );
        })}
      </div>

      {/* SEAT DETAILS MODAL */}
      {selectedSeatData && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden p-6 animate-in fade-in zoom-in-95 border border-slate-100">
            
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h2 className="text-xl font-black text-slate-800">Seat {selectedSeatData.id.toString().padStart(2, '0')}</h2>
              <button 
                onClick={() => setSelectedSeatId(null)} 
                className="text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 p-2 rounded-lg transition-colors"
              >
                <X size={20}/>
              </button>
            </div>
            
            {selectedSeatData.occupants.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-teal-50 text-teal-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User size={32} />
                </div>
                <p className="font-bold text-slate-800 text-lg">Completely Available</p>
                <p className="text-sm text-slate-500 mt-1">This seat is open for all shifts.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                {selectedSeatData.occupants.map(student => (
                  <div key={student.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl relative">
                    
                    <span className="absolute top-4 right-4 bg-white border border-slate-200 text-slate-600 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-sm">
                      {student.slot}
                    </span>
                    
                    <h4 className="font-bold text-slate-800 pr-20 text-lg">{student.name}</h4>
                    
                    <div className="mt-4 space-y-2.5">
                      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
                        <Phone size={16} className="text-blue-500" /> {student.phone}
                      </div>
                      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
                        <Calendar size={16} className="text-blue-500" /> Joined {student.joinDate}
                      </div>
                      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
                        <Clock size={16} className="text-blue-500" /> {student.duration || student.durationMonths || '1'} {student.planType === 'Daily' ? 'Days' : 'Months'}
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}