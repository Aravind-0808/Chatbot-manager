import { useEffect, useState } from 'react';
import { Users, Mail, Shield, UserPlus, Search, Filter, Eye, Edit, Trash2 } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { usersAPI } from '../services/api';

const roleColors = {
    'superadmin': 'bg-red-50 text-red-700 border-red-200',
    'super admin': 'bg-red-50 text-red-700 border-red-200',
    'admin': 'bg-purple-50 text-purple-700 border-purple-200',
    'manager': 'bg-blue-50 text-blue-700 border-blue-200',
    'editor': 'bg-green-50 text-green-700 border-green-200',
    'viewer': 'bg-gray-50 text-gray-700 border-gray-200',
};

const getInitials = (name = '') => {
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

export default function UsersPage() {
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const [usersRes, statsRes] = await Promise.all([
                usersAPI.getAll(),
                usersAPI.getStats().catch(() => ({ data: {} }))
            ]);
            setUsers(usersRes.data || []);
            setStats(statsRes.data || {});
        } catch (error) {
            console.error('Failed to load users', error);
        } finally {
            setLoading(false);
        }
    };

    const totalUsers = stats.total_users ?? users.length;
    const activeUsers = stats.active_users ?? users.filter(u => u.is_active !== false).length;
    const adminUsers = stats.admin_users ?? users.filter(u => (u.role || '').toLowerCase().includes('admin')).length;
    const inactiveUsers = stats.inactive_users ?? Math.max(totalUsers - activeUsers, 0);

    const handleDelete = async (user) => {
        const id = user._id || user.id;
        if (!id) return;
        const confirm = window.confirm(`Delete user ${user.full_name || user.name || user.email}?`);
        if (!confirm) return;
        try {
            await usersAPI.delete(id);
            await fetchUsers();
        } catch (error) {
            console.error('Failed to delete user', error);
        }
    };

    if (loading) {
        return (
            <div className="space-y-8">
                <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm flex items-center justify-center">
                    <div className="text-center">
                        <div className="w-16 h-16 border-4 border-[oklch(54.6%_0.245_262.881)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-slate-600 font-medium">Loading users...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-[oklch(95%_0.05_262.881)] rounded-2xl flex items-center justify-center">
                            <Users className="w-6 h-6 text-[oklch(54.6%_0.245_262.881)]" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold tracking-tight text-black">User Management</h1>
                            <p className="text-slate-600 font-medium">Manage user accounts and permissions.</p>
                        </div>
                    </div>
                    <NavLink to="/create-user" className="btn-primary flex items-center gap-2">
                        <UserPlus className="w-4 h-4" />
                        Add User
                    </NavLink>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                            <Users className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Total Users</p>
                            <p className="text-2xl font-extrabold text-black">{totalUsers}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                            <Shield className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Active Users</p>
                            <p className="text-2xl font-extrabold text-black">{activeUsers}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                            <Shield className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Admins</p>
                            <p className="text-2xl font-extrabold text-black">{adminUsers}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
                            <Users className="w-5 h-5 text-orange-600" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Inactive</p>
                            <p className="text-2xl font-extrabold text-black">{inactiveUsers}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
                {/* Table Header */}
                <div className="px-8 py-6 border-b border-slate-50">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-black">All Users</h2>
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search users..."
                                    className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-[oklch(54.6%_0.245_262.881)] w-64"
                                />
                            </div>
                            <button className="p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-all">
                                <Filter className="w-4 h-4 text-slate-600" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-50/50">
                            <tr>
                                <th className="px-8 py-4 text-left text-xs font-black uppercase text-slate-600 tracking-widest">User</th>
                                <th className="px-8 py-4 text-left text-xs font-black uppercase text-slate-600 tracking-widest">Role</th>
                                <th className="px-8 py-4 text-left text-xs font-black uppercase text-slate-600 tracking-widest">Status</th>
                                <th className="px-8 py-4 text-left text-xs font-black uppercase text-slate-600 tracking-widest">Last Active</th>
                                <th className="px-8 py-4 text-center text-xs font-black uppercase text-slate-600 tracking-widest">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-8 py-10 text-center text-slate-500 font-medium">
                                        No users found.
                                    </td>
                                </tr>
                            ) : (
                                users.map((user) => {
                                    const displayName = user.full_name || user.name || 'User';
                                    const email = user.email || '—';
                                    const role = (user.role || 'Admin');
                                    const normalizedRole = role.toLowerCase();
                                    const badge = roleColors[normalizedRole] || 'bg-gray-50 text-gray-700 border-gray-200';
                                    const isActive = user.is_active !== false;
                                    const lastActive = user.last_login ? new Date(user.last_login).toLocaleString() : '—';

                                    return (
                                        <tr key={user._id || user.id} className="hover:bg-slate-50/50 transition-all">
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                                                        {getInitials(displayName)}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-black">{displayName}</p>
                                                        <p className="text-sm text-slate-600 flex items-center gap-1">
                                                            <Mail className="w-3 h-3" />
                                                            {email}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${badge}`}>
                                                    {role}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500' : 'bg-slate-400'}`} />
                                                    <span className={`text-sm font-bold ${isActive ? 'text-green-700' : 'text-slate-600'}`}>
                                                        {isActive ? 'Active' : 'Inactive'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className="text-sm font-medium text-slate-600">{lastActive}</span>
                                            </td>
                                            <td className="px-8 py-6 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() => navigate(`/users/${user._id || user.id}`)}
                                                        className="p-2 bg-green-50 hover:bg-green-100 text-green-600 hover:text-green-800 rounded-lg transition-all"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/users/${user._id || user.id}/edit`)}
                                                        className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-800 rounded-lg transition-all"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(user)}
                                                        className="p-2 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-800 rounded-lg transition-all"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
