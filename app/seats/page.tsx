"use client"
import { useState, useEffect } from 'react';
import SeatMap from '@/components/SeatMap';
import { Plus, DoorOpen, X, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { SavedStudent } from '@/types';

type Room = { id: string; name: string; capacity: number; startSeat: number; endSeat: number; };

export default function SeatsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [students, setStudents] = useState<SavedStudent[]>([]); 
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  
  const [isAdding, setIsAdding] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null); 
  
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomStart, setNewRoomStart] = useState('');
  const [newRoomEnd, setNewRoomEnd] = useState('');

  useEffect(() => {
    refreshData(true); // true = run initial setup (like setting the active tab)
  }, []);

  // ⚡ UPDATED: Now fetches BOTH Students and Rooms from SQLite
  const refreshData = async (isInitialLoad = false) => {
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      try {
        // Fetch Students
        const dbStudents = await (window as any).electronAPI.getStudents();
        setStudents(dbStudents || []);

        // Fetch Rooms
        const dbRooms = await (window as any).electronAPI.getRooms();
        setRooms(dbRooms || []);
        
        // Auto-select the first room if loading for the first time
        if (isInitialLoad && dbRooms && dbRooms.length > 0) {
          setActiveRoomId(dbRooms[0].id);
        }
      } catch (error) {
        console.error("Failed to fetch data from DB:", error);
      }
    } else {
      // WEB FALLBACK
      const savedStudents = localStorage.getItem('libraryStudents');
      if (savedStudents) setStudents(JSON.parse(savedStudents));

      const savedRooms = localStorage.getItem('libraryRooms');
      if (savedRooms) {
        const parsedRooms = JSON.parse(savedRooms);
        setRooms(parsedRooms);
        if (isInitialLoad && parsedRooms.length > 0) setActiveRoomId(parsedRooms[0].id);
      }
    }
  };

  // ⚡ UPDATED TO ASYNC: Saves to SQLite
  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const start = Number(newRoomStart);
    const end = Number(newRoomEnd);
    
    if (!newRoomName || isNaN(start) || isNaN(end) || start <= 0 || end < start) {
      toast.error("Invalid seat range!");
      return;
    }

    // 1. Check for overlapping seats before saving
    const overlappingRoom = rooms.find(room => {
      if (editingRoomId === room.id) return false;
      return start <= room.endSeat && end >= room.startSeat;
    });

    if (overlappingRoom) {
      toast.error(`Collision! Seats ${start}-${end} overlap with ${overlappingRoom.name} (${overlappingRoom.startSeat}-${overlappingRoom.endSeat}).`);
      return; 
    }

    // 2. PREVENT ORPHANED STUDENTS
    if (editingRoomId) {
      const roomBeingEdited = rooms.find(r => r.id === editingRoomId);
      
      if (roomBeingEdited) {
        const studentsInRoom = students.filter(s => 
          Number(s.seatNumber) >= roomBeingEdited.startSeat && 
          Number(s.seatNumber) <= roomBeingEdited.endSeat
        );

        const orphanedStudents = studentsInRoom.filter(s => 
          Number(s.seatNumber) < start || Number(s.seatNumber) > end
        );

        if (orphanedStudents.length > 0) {
          toast.error(
            `Cannot shrink room: ${orphanedStudents.length} student(s) are in seats outside the new ${start}-${end} range. Reassign them first.`, 
            { duration: 5000 }
          );
          return; 
        }
      }
    }

    const capacity = (end - start) + 1;

    // ⚡ DATABASE SAVING LOGIC ⚡
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      try {
        if (editingRoomId) {
          // UPDATE SQLITE
          await (window as any).electronAPI.updateRoom({
            id: editingRoomId, name: newRoomName, capacity, startSeat: start, endSeat: end
          });
          toast.success("Room updated!");
        } else {
          // INSERT SQLITE
          const newRoomId = Date.now().toString();
          await (window as any).electronAPI.addRoom({
            id: newRoomId, name: newRoomName, capacity, startSeat: start, endSeat: end
          });
          setActiveRoomId(newRoomId);
          toast.success("New room created!");
        }
        await refreshData(); // Pull fresh list from DB
      } catch (err) {
        toast.error("Failed to save room to database.");
        return;
      }
    } else {
      // WEB FALLBACK SAVING
      let updatedRooms;
      if (editingRoomId) {
        updatedRooms = rooms.map(r => r.id === editingRoomId ? { ...r, name: newRoomName, capacity, startSeat: start, endSeat: end } : r);
      } else {
        const newRoom: Room = { id: Date.now().toString(), name: newRoomName, capacity, startSeat: start, endSeat: end };
        updatedRooms = [...rooms, newRoom];
        setActiveRoomId(newRoom.id);
      }
      setRooms(updatedRooms);
      localStorage.setItem('libraryRooms', JSON.stringify(updatedRooms));
      toast.success(editingRoomId ? "Room updated!" : "New room created!");
    }

    handleCancelForm();
  };

  const handleEditClick = (room: Room) => {
    setNewRoomName(room.name);
    setNewRoomStart(room.startSeat.toString());
    setNewRoomEnd(room.endSeat.toString());
    setEditingRoomId(room.id);
    setIsAdding(true);
  };

  // ⚡ UPDATED TO ASYNC: Deletes from SQLite
  const handleDeleteRoom = async (roomId: string) => {
    // Prevent deleting a room with active students
    const roomToDelete = rooms.find(r => r.id === roomId);
    if (roomToDelete) {
      const studentsInRoom = students.filter(s => 
        Number(s.seatNumber) >= roomToDelete.startSeat && 
        Number(s.seatNumber) <= roomToDelete.endSeat
      );
      
      if (studentsInRoom.length > 0) {
        toast.error(`Cannot delete room! There are ${studentsInRoom.length} students still assigned to seats here.`);
        return;
      }
    }

    const isConfirmed = window.confirm("Are you sure you want to delete this room?");
    if (isConfirmed) {
      if (typeof window !== 'undefined' && (window as any).electronAPI) {
        try {
          // DELETE FROM SQLITE
          await (window as any).electronAPI.deleteRoom(roomId);
          const freshRooms = await (window as any).electronAPI.getRooms();
          setRooms(freshRooms || []);
          if (activeRoomId === roomId) setActiveRoomId(freshRooms && freshRooms.length > 0 ? freshRooms[0].id : null);
          toast.success("Room deleted successfully.");
        } catch (err) {
          toast.error("Failed to delete room from database.");
        }
      } else {
        // WEB FALLBACK
        const updatedRooms = rooms.filter(r => r.id !== roomId);
        setRooms(updatedRooms);
        localStorage.setItem('libraryRooms', JSON.stringify(updatedRooms));
        if (activeRoomId === roomId) setActiveRoomId(updatedRooms.length > 0 ? updatedRooms[0].id : null);
        toast.success("Room deleted successfully.");
      }
    }
  };

  const handleCancelForm = () => {
    setNewRoomName(''); 
    setNewRoomStart(''); 
    setNewRoomEnd(''); 
    setIsAdding(false);
    setEditingRoomId(null);
  };

  const activeRoom = rooms.find(r => r.id === activeRoomId);
  const suggestedNextSeat = rooms.length > 0 ? Math.max(...rooms.map(r => r.endSeat)) + 1 : 1;

  return (
    <div className="bg-[#F8FAFC] min-h-screen space-y-6">
      
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Seat Management</h1>
          <p className="text-sm text-slate-500 mt-1">Manage study halls and seat capacities</p>
        </div>
        <button 
          onClick={() => isAdding ? handleCancelForm() : setIsAdding(true)}
          className="flex items-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
        >
          {isAdding ? <X size={18} /> : <Plus size={18} />}
          {isAdding ? 'Cancel' : 'Create New Room'}
        </button>
      </div>

      {isAdding && (
        <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-md animate-in slide-in-from-top-4 fade-in duration-200">
          <h3 className="text-lg font-bold text-slate-800 mb-4">
            {editingRoomId ? 'Edit Room Details' : 'New Room Details'}
          </h3>
          <form onSubmit={handleAddRoom} className="flex items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Room Name</label>
              <input 
                type="text" required placeholder="e.g., Room B"
                value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="w-32">
              <label className="block text-sm font-semibold text-slate-700 mb-1">From Seat</label>
              <input 
                type="text" inputMode="numeric" required 
                placeholder={!editingRoomId ? `e.g., ${suggestedNextSeat}` : "e.g., 31"}
                value={newRoomStart} onChange={(e) => setNewRoomStart(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="w-32">
              <label className="block text-sm font-semibold text-slate-700 mb-1">To Seat</label>
              <input 
                type="text" inputMode="numeric" required placeholder="e.g., 45"
                value={newRoomEnd} onChange={(e) => setNewRoomEnd(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-lg font-semibold transition-colors h-[42px]">
              {editingRoomId ? 'Update Room' : 'Save Room'}
            </button>
          </form>
        </div>
      )}

      {rooms.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => setActiveRoomId(room.id)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-colors whitespace-nowrap ${
                activeRoomId === room.id 
                ? 'bg-[#1D4ED8] text-white shadow-md' 
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-100'
              }`}
            >
              <DoorOpen size={18} />
              {room.name}
            </button>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-slate-400">
          No rooms created yet. Click "Create New Room" to get started!
        </div>
      )}

      {activeRoom && (
        <div className="animate-in fade-in duration-300">
          
          <div className="flex justify-end gap-4 mb-3 px-2">
            <button 
              onClick={() => handleEditClick(activeRoom)} 
              className="flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-[#2563EB] transition-colors"
            >
              <Edit2 size={16} /> Edit Room
            </button>
            <button 
              onClick={() => handleDeleteRoom(activeRoom.id)} 
              className="flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-red-500 transition-colors"
            >
              <Trash2 size={16} /> Delete Room
            </button>
          </div>

          <SeatMap 
            roomName={activeRoom.name} 
            totalSeats={activeRoom.capacity} 
            startSeat={activeRoom.startSeat} 
            endSeat={activeRoom.endSeat} // ⚡ ADDED: Explicitly pass the endSeat
            students={students} 
          />
        </div>
      )}
    </div>
  );
}