import React from 'react';
import { 
  Users, 
  UserCheck, 
  UserX, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight 
} from 'lucide-react';

export default function StatCards({ stats }) {
  const cards = [
    {
      id: 'total',
      title: 'Total Students',
      value: stats?.totalStudents ? stats.totalStudents.toLocaleString() : '1,450',
      icon: Users,
      trend: stats?.trends?.totalStudents?.value || '+4.2%',
      isPositive: true,
      trendLabel: 'vs last term',
      iconBg: 'bg-[#DCFCE7]',
      iconColor: 'text-[#16A34A]',
    },
    {
      id: 'present',
      title: 'Present Today',
      value: stats?.presentToday ? stats.presentToday.toLocaleString() : '1,328',
      icon: UserCheck,
      trend: stats?.trends?.presentToday?.value || '+2.8%',
      isPositive: true,
      trendLabel: 'vs yesterday',
      iconBg: 'bg-[#DCFCE7]',
      iconColor: 'text-[#16A34A]',
    },
    {
      id: 'absent',
      title: 'Absent Today',
      value: stats?.absentToday ? stats.absentToday.toLocaleString() : '74',
      icon: UserX,
      trend: stats?.trends?.absentToday?.value || '-1.4%',
      isPositive: false, // Down is good for absenteeism
      trendLabel: 'reduced by 12',
      iconBg: 'bg-rose-50',
      iconColor: 'text-rose-600',
    },
    {
      id: 'percentage',
      title: 'Attendance Rate',
      value: `${stats?.attendancePercentage || '91.6'}%`,
      icon: TrendingUp,
      trend: stats?.trends?.attendancePercentage?.value || '+3.1%',
      isPositive: true,
      trendLabel: 'above target (88%)',
      iconBg: 'bg-[#DCFCE7]',
      iconColor: 'text-[#16A34A]',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="p-5 sm:p-6 bg-white rounded-2xl border border-[#E5E7EB] shadow-xs hover:shadow-md hover:border-[#22C55E]/40 transition-all duration-200 flex flex-col justify-between group"
          >
            {/* Card Header: Title & Icon */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {card.title}
              </span>
              <div className={`w-10 h-10 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center transition-transform group-hover:scale-105 duration-200`}>
                <Icon className="w-5 h-5 stroke-[2]" />
              </div>
            </div>

            {/* Main Metric Value */}
            <div className="mt-4">
              <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                {card.value}
              </div>

              {/* Trend Pill */}
              <div className="mt-2.5 flex items-center gap-2">
                <span className={`inline-flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-full ${
                  card.isPositive 
                    ? 'bg-[#DCFCE7] text-[#16A34A]' 
                    : 'bg-emerald-50 text-[#16A34A]'
                }`}>
                  {card.isPositive ? (
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  )}
                  {card.trend}
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {card.trendLabel}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
