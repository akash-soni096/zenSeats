import { Armchair, User, CheckCircle2, Timer } from 'lucide-react';

interface DashboardStatsProps {
  totalSeats: number;
  occupied: number;
  expiringSoon: number;
  onExpiringClick: () => void; // <-- Add this function prop
}

export default function DashboardStats({ totalSeats, occupied, expiringSoon, onExpiringClick }: DashboardStatsProps) {
  const available = totalSeats - occupied;

  const statsData = [
    { title: 'TOTAL SEATS', value: totalSeats, icon: Armchair, borderClass: 'border-blue-600', iconBg: 'bg-blue-50', iconColor: 'text-blue-300' },
    { title: 'OCCUPIED', value: occupied, icon: User, borderClass: 'border-red-600', iconBg: 'bg-red-50', iconColor: 'text-red-300' },
    { title: 'AVAILABLE', value: available, icon: CheckCircle2, borderClass: 'border-green-700', iconBg: 'bg-green-50', iconColor: 'text-green-300' },
    { 
      title: 'EXPIRING SOON', 
      value: expiringSoon, 
      icon: Timer, 
      borderClass: 'border-slate-400', 
      iconBg: 'bg-slate-100', 
      iconColor: 'text-slate-500',
      isClickable: true // Flag to know which one to make clickable
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statsData.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <div
            key={index}
            onClick={stat.isClickable ? onExpiringClick : undefined}
            className={`bg-white rounded-xl shadow-sm border-l-4 ${stat.borderClass} p-6 flex items-center justify-between ${stat.isClickable ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}
          >
            <div>
              <p className="text-slate-400 text-xs font-semibold tracking-wider mb-1">{stat.title}</p>
              <h3 className="text-3xl font-bold text-slate-800">{stat.value.toString().padStart(2, '0')}</h3>
            </div>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${stat.iconBg}`}>
              <Icon className={stat.iconColor} size={24} strokeWidth={2.5} />
            </div>
          </div>
        );
      })}
    </div>
  );
}