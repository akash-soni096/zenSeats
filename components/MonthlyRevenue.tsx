import { ArrowRight } from 'lucide-react';

// We explicitly tell TypeScript that this component accepts a 'revenue' number
export default function MonthlyRevenue({ revenue }: { revenue: number }) {
  return (
    <div className="bg-[#1D4ED8] rounded-2xl p-6 relative overflow-hidden shadow-md h-full">
      <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-blue-400 opacity-20 rounded-full blur-2xl"></div>
      <div className="absolute top-4 -right-4 w-16 h-16 bg-blue-300 opacity-20 rounded-full blur-xl"></div>

      <div className="relative z-10">
        <h3 className="text-blue-100 text-sm font-medium mb-1">Monthly Revenue</h3>
        
        {/* Render the dynamic revenue here */}
        <div className="text-4xl font-extrabold text-white tracking-tight mb-3">
          ₹ {revenue.toLocaleString('en-IN')}
        </div>
        
        <p className="text-blue-200 text-sm leading-relaxed mb-6 w-5/6">
          Check revenue and attendance trends for this month.
        </p>
        
        <button className="flex items-center gap-2 text-white font-semibold text-sm hover:text-blue-100 transition-colors group">
          View Report 
          <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}