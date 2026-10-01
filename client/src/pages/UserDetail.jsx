import { useEffect, useState } from 'react';
import { useNavigate, useParams, NavLink } from 'react-router-dom';
import { ArrowLeft, Mail, Edit3 } from 'lucide-react';
import { usersAPI } from '../services/api';

export default function UserDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadUser = async () => {
            try {
                const res = await usersAPI.getById(id);
                setUser(res.data);
            } catch (err) {
                const detail = err.response?.data?.detail || 'Failed to load user';
                setError(detail);
            } finally {
                setLoading(false);
            }
        };

        loadUser();
    }, [id]);

    if (loading) {
        return (
            <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-[oklch(54.6%_0.245_262.881)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-medium">Loading user...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-6">
                <NavLink to="/users" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[oklch(54.6%_0.245_262.881)] transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Users
                </NavLink>
                <div className="bg-white rounded-[2rem] border border-red-100 p-8 shadow-sm text-center">
                    <p className="text-red-700 font-semibold">{error}</p>
                </div>
            </div>
        );
    }

    if (!user) return null;

    const isActive = user.is_active !== false;
    const lastLogin = user.last_login ? new Date(user.last_login).toLocaleString() : '—';

    return (
        <div className="space-y-8">
            <NavLink to="/users" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[oklch(54.6%_0.245_262.881)] transition-colors">
                <ArrowLeft className="w-4 h-4" />
                Back to Users
            </NavLink>

            <div className="bg-white rounded-[2rem] border border-slate-100 p-10 shadow-xl shadow-slate-200/20">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-[oklch(54.6%_0.245_262.881)] rounded-2xl flex items-center justify-center text-white text-2xl font-bold">
                            {getInitials(user.full_name || user.name || 'User')}
                        </div>
                        <div>
                            <p className="text-sm font-black uppercase text-slate-500 tracking-widest">User Profile</p>
                            <h1 className="text-2xl font-extrabold text-black">{user.full_name || user.name || 'User'}</h1>
                            <div className="flex items-center gap-2 mt-1 text-sm text-slate-600">
                                <Mail className="w-4 h-4" />
                                <span>{user.email}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => navigate(`/users/${user._id || user.id}/edit`)}
                            className="px-4 py-2 rounded-xl bg-[oklch(54.6%_0.245_262.881)] text-white text-sm font-bold hover:bg-[oklch(45%_0.245_262.881)] transition-all"
                        >
                            <div className="flex items-center gap-2">
                                <Edit3 className="w-4 h-4" />
                                Edit User
                            </div>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 rounded-2xl border border-slate-100 bg-slate-50/50">
                        <p className="text-xs font-black uppercase text-slate-500 tracking-widest mb-2">Role</p>
                        <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border bg-purple-50 text-purple-700 border-purple-200">
                            {user.role || 'Admin'}
                        </div>
                    </div>
                    <div className="p-6 rounded-2xl border border-slate-100 bg-slate-50/50">
                        <p className="text-xs font-black uppercase text-slate-500 tracking-widest mb-2">Status</p>
                        <div className="flex items-center gap-2 text-sm font-bold">
                            <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500' : 'bg-slate-400'}`}></span>
                            <span className={isActive ? 'text-green-700' : 'text-slate-600'}>{isActive ? 'Active' : 'Inactive'}</span>
                        </div>
                    </div>
                    <div className="p-6 rounded-2xl border border-slate-100 bg-slate-50/50">
                        <p className="text-xs font-black uppercase text-slate-500 tracking-widest mb-2">Last Login</p>
                        <p className="text-sm font-medium text-slate-700">{lastLogin}</p>
                    </div>
                    <div className="p-6 rounded-2xl border border-slate-100 bg-slate-50/50">
                        <p className="text-xs font-black uppercase text-slate-500 tracking-widest mb-2">User ID</p>
                        <p className="text-sm font-mono text-slate-700 break-all">{user._id || user.id}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

function getInitials(name = '') {
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}
