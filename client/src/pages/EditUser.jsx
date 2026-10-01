import { useEffect, useState } from 'react';
import { useNavigate, useParams, NavLink } from 'react-router-dom';
import { ArrowLeft, User, Mail, Shield, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { usersAPI } from '../services/api';

export default function EditUser() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        full_name: '',
        email: '',
        role: 'admin',
        is_active: true,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const loadUser = async () => {
            try {
                const res = await usersAPI.getById(id);
                const user = res.data;
                setForm({
                    full_name: user.full_name || user.name || '',
                    email: user.email || '',
                    role: (user.role || 'admin'),
                    is_active: user.is_active !== false,
                });
            } catch (err) {
                const detail = err.response?.data?.detail || 'Failed to load user';
                setError(detail);
            } finally {
                setLoading(false);
            }
        };

        loadUser();
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setSaving(true);
        try {
            await usersAPI.update(id, {
                full_name: form.full_name,
                email: form.email,
                role: form.role,
                is_active: form.is_active,
            });
            setSuccess('User updated successfully');
            setTimeout(() => navigate('/users'), 600);
        } catch (err) {
            const detail = err.response?.data?.detail || 'Failed to update user';
            setError(detail);
        } finally {
            setSaving(false);
        }
    };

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

    return (
        <div className="space-y-8">
            <NavLink to="/users" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[oklch(54.6%_0.245_262.881)] transition-colors">
                <ArrowLeft className="w-4 h-4" />
                Back to Users
            </NavLink>

            <div className="bg-white rounded-[2rem] border border-slate-100 p-10 shadow-xl shadow-slate-200/20">
                <div className="mb-10 text-center">
                    <div className="w-16 h-16 bg-[oklch(54.6%_0.245_262.881)] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_30%]">
                        <User className="text-white w-8 h-8" />
                    </div>
                    <h1 className="font-extrabold text-black">Edit User</h1>
                    <p className="text-slate-600 mt-2 font-medium">Update details and status.</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-red-800 font-medium">{error}</p>
                    </div>
                )}
                {success && (
                    <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-green-800 font-medium">{success}</p>
                    </div>
                )}

                <form className="space-y-8" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Full Name</label>
                            <input
                                type="text"
                                value={form.full_name}
                                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                                placeholder="e.g. Jane Doe"
                                required
                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    placeholder="jane@company.com"
                                    required
                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-14 pr-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Role</label>
                            <div className="relative">
                                <Shield className="absolute left-5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                                <select
                                    value={form.role}
                                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-14 pr-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black appearance-none"
                                >
                                    <option value="admin">Admin</option>
                                    <option value="super_admin">Super Admin</option>
                                    <option value="manager">Manager</option>
                                    <option value="editor">Editor</option>
                                    <option value="viewer">Viewer</option>
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Status</label>
                            <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5">
                                <input
                                    type="checkbox"
                                    id="is-active"
                                    checked={form.is_active}
                                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                    className="w-4 h-4 text-[oklch(54.6%_0.245_262.881)] border-slate-300 rounded"
                                />
                                <label htmlFor="is-active" className="text-sm font-medium text-slate-700">Active</label>
                            </div>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-4 bg-[oklch(54.6%_0.245_262.881)] text-white rounded-2xl text-lg font-black shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_20%] hover:bg-[oklch(45%_0.245_262.881)] transition-all active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        <Save className="w-5 h-5" />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </form>
            </div>
        </div>
    );
}
