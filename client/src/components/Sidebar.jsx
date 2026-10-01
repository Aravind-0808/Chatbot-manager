import {
    LayoutDashboard,
    Bot,
    FileText,
    Settings,
    LogOut,
    Plus,
    Users,
    X
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navigation = [
    {
        items: [
            { name: 'Dashboard', href: '/', icon: LayoutDashboard },
            { name: 'Chatbots', href: '/chatbots', icon: Bot },
            { name: 'Create Chatbot', href: '/create-bot', icon: Plus },
            { name: 'Documents', href: '/documents', icon: FileText },
            { name: 'Users', href: '/users', icon: Users },
            { name: 'Settings', href: '/settings', icon: Settings },
        ]
    }
];

export default function Sidebar({ onClose }) {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="w-64 h-full bg-white border-r border-slate-100 flex flex-col shadow-sm shadow-slate-200/50">
            {/* Brand Header */}
            <div className="h-20 flex items-center justify-between px-8">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-[oklch(54.6%_0.245_262.881)] rounded-xl flex items-center justify-center text-white shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_20%]">
                        <Bot size={20} />
                    </div>
                    <span className="text-xl font-black text-slate-800 tracking-tight">EightHex</span>
                </div>

                {/* Mobile Close Button */}
                <button
                    onClick={onClose}
                    className="lg:hidden p-2 text-slate-400 hover:text-black hover:bg-slate-50 rounded-lg transition-all"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto pt-6 pb-8 space-y-8 no-scrollbar">
                {navigation.map((section) => (
                    <div key={section.label}>
                        <span className="px-8 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4 block leading-none">
                            {section.label}
                        </span>
                        <div className="space-y-7">
                            {section.items.map((item) => (
                                <NavLink
                                    key={item.name}
                                    to={item.href}
                                    onClick={() => {
                                        if (window.innerWidth < 1024) onClose();
                                    }}
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 px-8 py-3 text-sm font-bold transition-all ${isActive
                                            ? 'text-[oklch(54.6%_0.245_262.881)] bg-[oklch(95%_0.05_262.881)] border-r-4 border-[oklch(54.6%_0.245_262.881)]'
                                            : 'text-slate-500 hover:text-[oklch(54.6%_0.245_262.881)] hover:bg-slate-50'
                                        }`
                                    }
                                >
                                    <item.icon className="w-5 h-5" />
                                    {item.name}
                                </NavLink>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Logout */}
            <div className="p-6">
                <button 
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-4 py-3 text-sm font-bold text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                >
                    <LogOut size={20} />
                    Log out
                </button>
            </div>
        </div>
    );
}
