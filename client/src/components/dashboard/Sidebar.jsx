import { LayoutDashboard, MessageSquare, Users, Settings, LogOut, BarChart3, Bot, Zap } from "lucide-react";
import { cn } from "../../utils/cn";

const sidebarItems = [
    { icon: LayoutDashboard, label: "Overview", active: true },
    { icon: MessageSquare, label: "Chats" },
    { icon: Bot, label: "Bots" },
    { icon: Users, label: "Users" },
    { icon: BarChart3, label: "Charts" },
    { icon: Settings, label: "Setup" },
];

export function Sidebar() {
    return (
        <aside className="fixed left-0 top-0 h-screen w-20 flex flex-col items-center py-8 border-r border-slate-100 bg-white z-[100]">
            <div className="mb-12">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                    <Zap className="text-white w-5 h-5 fill-white" />
                </div>
            </div>

            <nav className="flex-1 flex flex-col gap-8">
                {sidebarItems.map((item, index) => (
                    <button
                        key={index}
                        className={cn(
                            "p-3 rounded-xl transition-all duration-200 group relative",
                            item.active
                                ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                                : "text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                        )}
                    >
                        <item.icon size={22} strokeWidth={item.active ? 2.5 : 2} />
                    </button>
                ))}
            </nav>

            <div className="mt-auto">
                <button className="p-3 text-slate-400 hover:text-black transition-colors rounded-xl hover:bg-slate-50">
                    <LogOut size={22} />
                </button>
            </div>
        </aside>
    );
}
