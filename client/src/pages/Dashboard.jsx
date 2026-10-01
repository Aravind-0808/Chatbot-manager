import { useState, useEffect } from 'react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import {
    TrendingUp, TrendingDown, Plus, Users,
    Bot, FileText, MessageSquare
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { dashboardAPI } from '../services/api';

const iconMap = {
    'Total Chatbots': Bot,
    'Documents Indexed': FileText,
    'Total Chats': MessageSquare,
    'Active Users': Users,
};

export default function Dashboard() {
    const [stats, setStats] = useState([]);
    const [chartData, setChartData] = useState([]);
    const [pieData, setPieData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const [statsRes, activityRes, distributionRes] = await Promise.all([
                dashboardAPI.getStats(),
                dashboardAPI.getChatActivity(),
                dashboardAPI.getBotDistribution()
            ]);

            // Process stats with icons
            const statsWithIcons = statsRes.data.stats.map(stat => ({
                ...stat,
                icon: iconMap[stat.label] || Bot
            }));
            setStats(statsWithIcons);

            // Set chart data
            setChartData(activityRes.data.data);

            // Set pie data
            setPieData(distributionRes.data.data);
        } catch (err) {
            console.error('Failed to fetch dashboard data:', err);
            setError('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-[oklch(54.6%_0.245_262.881)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-medium">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
                <p className="text-red-800 font-medium">{error}</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">

            {/* Primary White Canvas Container */}
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-8 space-y-12">

                {/* Stats Row */}
                <div className="flex flex-wrap items-center gap-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 flex-1 gap-8">
                        {stats.map((stat) => (
                            <div key={stat.label} className="border-r border-slate-50 last:border-0 pr-8">
                                <div className="flex items-center gap-2 mb-2 text-slate-400">
                                    <stat.icon size={14} strokeWidth={3} />
                                    <span className="text-[10px] font-black uppercase tracking-[0.1em]">{stat.label}</span>
                                </div>
                                <div className="flex items-baseline gap-3">
                                    <span className="text-3xl font-black text-slate-800 tracking-tight">{stat.value}</span>
                                    <div className={`flex items-center text-[10px] font-bold ${stat.trend === 'up' ? 'text-[oklch(54.6%_0.245_262.881)]' : 'text-slate-400'}`}>
                                        {stat.trend === 'up' ? <TrendingUp size={10} className="mr-0.5" /> : <TrendingDown size={10} className="mr-0.5" />}
                                        {stat.change}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <NavLink to="/create-bot" className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-100 rounded-[1.5rem] text-slate-300 hover:text-[oklch(54.6%_0.245_262.881)] hover:border-[oklch(54.6%_0.245_262.881)] transition-all group bg-slate-50/30">
                        <Plus size={24} className="mb-1" />
                        <span className="text-[9px] font-black uppercase tracking-widest">Create Bot</span>
                    </NavLink>
                </div>

                {/* Large Chat Activity Chart */}
                <div className="space-y-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Active Conversation Trends</h3>
                            <p className="text-xs font-bold text-slate-400 mt-1">Daily message throughput volume</p>
                        </div>
                        <div className="flex gap-4 text-[10px] font-black uppercase tracking-[0.1em] text-[oklch(54.6%_0.245_262.881)] bg-[oklch(95%_0.05_262.881)] px-3 py-1 rounded-full">
                            All Nodes Syncing
                        </div>
                    </div>
                    <div className="h-[320px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="chats"
                                    stroke="oklch(54.6% 0.245 262.881)"
                                    strokeWidth={4}
                                    fillOpacity={0.1}
                                    fill="oklch(54.6% 0.245 262.881)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Bottom Row: Bot Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-12 border-t border-slate-50">

                    <div className="lg:col-span-12 space-y-8">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Intelligence Allocation</h3>
                            <button className="text-[10px] font-black uppercase text-[oklch(54.6%_0.245_262.881)] hover:underline">Full Analytics Report</button>
                        </div>
                        {pieData.length === 0 ? (
                            <div className="text-center py-12">
                                <Bot className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                <p className="text-slate-600 font-medium">No chatbot usage data yet</p>
                                <p className="text-sm text-slate-500 mt-2">Start conversations to see the distribution</p>
                            </div>
                        ) : (
                            <div className="flex items-center gap-16">
                                <div className="w-[220px] h-[220px] shrink-0">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={pieData}
                                                innerRadius={70}
                                                outerRadius={100}
                                                paddingAngle={8}
                                                dataKey="value"
                                                stroke="none"
                                            >
                                                {pieData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="grid grid-cols-3 gap-x-12 gap-y-6 flex-1">
                                    {pieData.map((item) => (
                                        <div key={item.name} className="space-y-2 group cursor-pointer">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                                                <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider group-hover:text-slate-800 transition-colors">{item.name}</span>
                                            </div>
                                            <div className="flex items-end gap-2">
                                                <span className="text-2xl font-black text-slate-800 leading-none">{item.value}%</span>
                                                <span className="text-[10px] font-bold text-[oklch(54.6%_0.245_262.881)] mb-0.5">Active</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                </div>

            </div>
        </div>
    );
}
