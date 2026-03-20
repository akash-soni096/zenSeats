"use client"
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image'; // ⚡ ADDED NEXT IMAGE
import { LayoutDashboard, Users, Armchair, BarChart3, Settings, LogOut, ShieldCheck, User as UserIcon, Activity } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider'; 

export default function Sidebar() {
  const pathname = usePathname();
  const { role, logout } = useAuth(); 

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/', allowedRoles: ['owner', 'staff'] },
    { name: 'Students', icon: Users, path: '/students', allowedRoles: ['owner', 'staff'] },
    { name: 'Seat Map', icon: Armchair, path: '/seats', allowedRoles: ['owner', 'staff'] },
    
    // ⚡ RESTRICTED TO OWNER ONLY
    { name: 'Analytics', icon: BarChart3, path: '/analytics', allowedRoles: ['owner'] }, 
    { name: 'Settings', icon: Settings, path: '/settings', allowedRoles: ['owner'] },
    { name: 'Activity Logs', icon: Activity, path: '/logs', allowedRoles: ['owner'] }, 
  ];

  // ⚡ FILTER ITEMS BASED ON ROLE
  const visibleMenuItems = menuItems.filter(item => item.allowedRoles.includes(role || ''));

  return (
    <div className="w-64 bg-white border-r border-slate-100 flex flex-col h-screen shadow-sm relative z-10">
      
      {/* ⚡ BRANDING UPDATED TO ZENSEATS LOGO */}
      <div className="p-6 flex justify-center items-center border-b border-slate-100 pb-8">
        <Image 
          src="/logo.jpg" 
          alt="ZenSeats Logo" 
          width={150} 
          height={150} 
          priority
          className="drop-shadow-sm"
        />
      </div>

      {/* NAVIGATION LINKS */}
      <div className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.path;
          
          return (
            <Link 
              key={item.name} 
              href={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                isActive 
                  ? 'bg-blue-50 text-[#2563EB]' 
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              <Icon size={20} className={isActive ? 'text-[#2563EB]' : 'text-slate-400'} />
              {item.name}
            </Link>
          );
        })}
      </div>

      {/* FOOTER WITH ROLE BADGE & LOGOUT BUTTON */}
      <div className="p-4 border-t border-slate-100">
        
        {/* Role Indicator */}
        <div className="flex items-center justify-center gap-2 mb-3 py-2 bg-slate-50 rounded-lg text-xs font-bold text-slate-500 uppercase tracking-wider border border-slate-100">
          {role === 'owner' ? <ShieldCheck size={14} className="text-emerald-500" /> : <UserIcon size={14} className="text-[#2563EB]" />}
          Role: {role}
        </div>

        {/* Logout Button */}
        <button 
          onClick={logout}
          className="w-full flex items-center justify-center px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
        >
          <LogOut size={18} className="mr-2" />
          Secure Logout
        </button>
      </div>
      
    </div>
  );
}