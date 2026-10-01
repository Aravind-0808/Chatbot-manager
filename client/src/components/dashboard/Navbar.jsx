import { Search, Bell, ChevronDown } from "lucide-react";

export function Navbar() {
    return (
        <header className="h-16 flex items-center justify-between mb-8 sticky top-0 z-40 bg-white/80 backdrop-blur-md">
            <div className="flex items-center gap-4 flex-1 max-w-lg">
                <div className="relative w-full group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                    <input
                        type="text"
                        placeholder="Search documents or records..."
                        className="w-full bg-slate-50 border border-slate-100 focus:border-blue-500 focus:bg-white rounded-xl pl-12 pr-4 py-2.5 outline-none transition-all font-medium text-sm text-black"
                    />
                </div>
            </div>

            <div className="flex items-center gap-6">
                <button className="relative p-2.5 rounded-xl text-slate-400 hover:text-black hover:bg-slate-100 transition-all">
                    <Bell size={20} />
                    <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-blue-600 rounded-full border-2 border-white"></span>
                </button>

                <div className="h-8 w-px bg-slate-100"></div>

                <div className="flex items-center gap-3 cursor-pointer group p-1 pr-3 rounded-xl hover:bg-slate-50 transition-all">
                    <div className="w-9 h-9 rounded-lg bg-black flex items-center justify-center font-bold text-white text-xs shadow-sm">
                        AR
                    </div>
                    <div className="hidden sm:block">
                        <p className="text-sm font-bold leading-none text-black">A. Rivera</p>
                        <p className="text-[10px] font-black text-blue-600 mt-1 uppercase tracking-tighter">Admin</p>
                    </div>
                    <ChevronDown size={14} className="text-slate-400 group-hover:text-black transition-colors" />
                </div>
            </div>
        </header>
    );
}
