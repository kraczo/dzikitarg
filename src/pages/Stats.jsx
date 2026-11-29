import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, Package, Wallet } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from 'date-fns';
import { pl } from 'date-fns/locale';

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="bg-[#2d2a26] rounded-xl p-4 flex items-center gap-3">
      <div className="w-11 h-11 rounded-full bg-[#1a1a1a] flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-[#c4a77d]" />
      </div>
      <div>
        <p className="text-xl font-bold text-[#f5f0e8]">{value}</p>
        <p className="text-xs text-[#8b8580]">{label}</p>
        {sub && <p className="text-xs text-[#c4a77d] mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#2d2a26] border border-[#3d3a35] rounded-xl px-3 py-2 text-xs">
        <p className="text-[#c4a77d] font-semibold mb-1">{label}</p>
        {payload.map(p => (
          <p key={p.dataKey} className="text-[#f5f0e8]">
            {p.name}: <span className="font-bold">{p.dataKey === 'revenue' ? `${p.value} zł` : p.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Stats() {
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const { data: myItems = [] } = useQuery({
    queryKey: ['myListings', user?.email],
    queryFn: () => base44.entities.Item.filter({ created_by: user.email }),
    enabled: !!user
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['allSalesOrders', user?.email],
    queryFn: async () => {
      if (!user || myItems.length === 0) return [];
      const all = await base44.entities.Order.filter({ status: 'delivered' });
      const myIds = new Set(myItems.map(i => i.id));
      return all.filter(o => myIds.has(o.item_id));
    },
    enabled: !!user && myItems.length > 0
  });

  // Build last 6 months chart data
  const chartData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const monthDate = subMonths(now, 5 - i);
      const start = startOfMonth(monthDate);
      const end = endOfMonth(monthDate);
      const monthOrders = orders.filter(o =>
        isWithinInterval(new Date(o.created_date), { start, end })
      );
      const monthItems = myItems.filter(item =>
        isWithinInterval(new Date(item.created_date), { start, end })
      );
      return {
        name: format(monthDate, 'MMM', { locale: pl }),
        revenue: monthOrders.reduce((sum, o) => sum + (o.total_amount || o.amount || 0), 0),
        items: monthItems.length,
      };
    });
  }, [orders, myItems]);

  // This month stats
  const now = new Date();
  const thisMonthStart = startOfMonth(now);
  const thisMonthEnd = endOfMonth(now);

  const thisMonthOrders = orders.filter(o =>
    isWithinInterval(new Date(o.created_date), { start: thisMonthStart, end: thisMonthEnd })
  );
  const thisMonthItems = myItems.filter(i =>
    isWithinInterval(new Date(i.created_date), { start: thisMonthStart, end: thisMonthEnd })
  );
  const thisMonthRevenue = thisMonthOrders.reduce((sum, o) => sum + (o.total_amount || o.amount || 0), 0);
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total_amount || o.amount || 0), 0);

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-1">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Statystyki sprzedaży</h1>
        </div>
      </header>

      <div className="px-4 py-5 space-y-4">

        {/* Wallet */}
        <div className="bg-gradient-to-r from-[#c4a77d] to-[#8b7355] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="w-5 h-5 text-[#1a1a1a]" />
            <p className="text-sm font-semibold text-[#1a1a1a]">Portfel — łączna sprzedaż</p>
          </div>
          <p className="text-4xl font-bold text-[#1a1a1a]">{totalRevenue.toLocaleString('pl-PL')} zł</p>
          <p className="text-xs text-[#1a1a1a]/70 mt-1">{orders.length} zrealizowanych zamówień</p>
        </div>

        {/* This month cards */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={TrendingUp}
            label="Przychód w tym miesiącu"
            value={`${thisMonthRevenue.toLocaleString('pl-PL')} zł`}
            sub={`${thisMonthOrders.length} sprzedanych`}
          />
          <StatCard
            icon={Package}
            label="Wystawione w tym miesiącu"
            value={thisMonthItems.length}
            sub={`Łącznie: ${myItems.length}`}
          />
        </div>

        {/* Chart */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <p className="text-sm font-semibold text-[#f5f0e8] mb-4">Ostatnie 6 miesięcy</p>

          <p className="text-xs text-[#8b8580] mb-2">Przychód (zł)</p>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={chartData} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3d3a35" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#8b8580', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8b8580', fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="revenue" name="Przychód" fill="#c4a77d" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>

          <p className="text-xs text-[#8b8580] mt-4 mb-2">Wystawione przedmioty</p>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={chartData} barSize={18}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3d3a35" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#8b8580', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8b8580', fontSize: 11 }} axisLine={false} tickLine={false} width={40} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="items" name="Wystawione" fill="#5a6650" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* All time summary */}
        <div className="bg-[#2d2a26] rounded-xl p-4 space-y-3">
          <p className="text-sm font-semibold text-[#f5f0e8]">Podsumowanie ogólne</p>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div>
              <p className="text-2xl font-bold text-[#c4a77d]">{myItems.length}</p>
              <p className="text-xs text-[#8b8580]">Wszystkie ogłoszenia</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#c4a77d]">{myItems.filter(i => i.status === 'sold').length}</p>
              <p className="text-xs text-[#8b8580]">Sprzedane</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#c4a77d]">{myItems.filter(i => i.status === 'available').length}</p>
              <p className="text-xs text-[#8b8580]">Aktywne</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#c4a77d]">{orders.length}</p>
              <p className="text-xs text-[#8b8580]">Zrealizowane zamówienia</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}