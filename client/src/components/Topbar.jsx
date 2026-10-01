import { Search, Bell, HelpCircle, ChevronDown, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Topbar({ onMenuClick }) {
    const { user } = useAuth();
    
    return (
        <header className="fixed top-0 right-0 left-0 lg:left-64 h-20 bg-white border-b border-slate-100 px-6 lg:px-10 flex items-center justify-between z-40 transition-all duration-300">
            {/* Mobile Menu & Search */}
            <div className="flex items-center gap-4 flex-1 max-w-xl">
                <button
                    onClick={onMenuClick}
                    className="lg:hidden p-2.5 text-slate-500 hover:text-black hover:bg-slate-50 rounded-xl transition-all"
                >
                    <Menu size={20} />
                </button>

                <div className="relative group flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 group-focus-within:text-[oklch(54.6%_0.245_262.881)] transition-colors" />
                    <input
                        type="text"
                        placeholder="Search..."
                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-4 py-3 text-sm font-semibold outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all text-slate-800 shadow-sm"
                    />
                </div>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-2 lg:gap-4 ml-4">
                <button className="hidden sm:flex p-2.5 text-slate-400 hover:text-[oklch(54.6%_0.245_262.881)] hover:bg-[oklch(95%_0.05_262.881)] rounded-xl transition-all">
                    <HelpCircle size={20} />
                </button>

                <button className="relative p-2.5 text-slate-400 hover:text-[oklch(54.6%_0.245_262.881)] hover:bg-[oklch(95%_0.05_262.881)] rounded-xl transition-all">
                    <Bell size={20} />
                    <span className="absolute top-3 right-3 w-2 h-2 bg-[oklch(54.6%_0.245_262.881)] rounded-full border-2 border-white"></span>
                </button>

                <div className="hidden sm:block h-8 w-px bg-slate-100 mx-2"></div>

                {/* User Avatar Section */}
                <div className="flex items-center gap-3 pl-2 cursor-pointer group hover:bg-slate-50 p-1 pr-1 lg:pr-3 rounded-2xl transition-all">
                    <div className="relative shrink-0">
                        <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-[oklch(54.6%_0.245_262.881)] p-0.5 shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_20%]">
                            <img
                                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.full_name || 'Admin')}&background=${encodeURIComponent('oklch(54.6% 0.245 262.881)')}&color=fff`}
                                alt="Profile"
                                className="w-full h-full rounded-[10px] object-cover"
                            />
                        </div>
                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 lg:w-3.5 lg:h-3.5 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    <div className="hidden lg:block text-left">
                        <div className="flex items-center gap-1">
                            <p className="text-sm font-black text-slate-800 leading-none">{user?.full_name || 'Admin'}</p>
                            <ChevronDown size={14} className="text-slate-400 group-hover:text-[oklch(54.6%_0.245_262.881)] transition-colors" />
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Admin</p>
                    </div>
                </div>
            </div>
        </header>
    );
}
