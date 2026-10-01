import { ArrowUpRight, ArrowDownRight, MessagesSquare, Users, Zap, Heart } from "lucide-react";
import { cn } from "../../utils/cn";

const icons = {
    MessagesSquare,
    Users,
    Zap,
    Heart
};

export function StatCard({ label, value, change, trend, icon }) {
    const Icon = icons[icon];

    return (
        <div className="glass glass-hover p-6 rounded-3xl relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all"></div>

            <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-2xl bg-white/5 text-primary">
                    <Icon className="w-6 h-6" />
                </div>
                <div className={cn(
                    "flex items-center gap-1 text-sm font-medium",
                    trend === 'up' ? "text-emerald-400" : "text-rose-400"
                )}>
                    {change}
                    {trend === 'up' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                </div>
            </div>

            <div>
                <h3 className="text-muted text-sm mb-1">{label}</h3>
                <p className="text-3xl font-bold tracking-tight">{value}</p>
            </div>
        </div>
    );
}
