import { useState } from 'react';
import { ArrowLeft, User, Mail, Shield, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { usersAPI } from '../services/api';

export default function CreateUser() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        full_name: '',
        email: '',
        role: 'admin',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (form.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);
        try {
            await usersAPI.create({
                full_name: form.full_name,
                email: form.email,
                role: form.role,
                password: form.password,
            });
            setSuccess('User created successfully');
            setTimeout(() => navigate('/users'), 600);
        } catch (err) {
            const detail = err.response?.data?.detail || 'Failed to create user';
            setError(detail);
        } finally {
            setLoading(false);
        }
    };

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
                    <h1 className="font-extrabold text-black">Add New User</h1>
                    <p className="text-slate-600 mt-2 font-medium">All users are admins by default.</p>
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
                                placeholder="e.g. John Doe"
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
                                    placeholder="john@company.com"
                                    required
                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-14 pr-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black"
                                />
                            </div>
                        </div>
                    </div>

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
                        <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Password</label>
                        <input
                            type="password"
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            placeholder="Enter a secure password"
                            required
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Confirm Password</label>
                        <input
                            type="password"
                            value={form.confirmPassword}
                            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                            placeholder="Confirm the password"
                            required
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-[oklch(54.6%_0.245_262.881)] text-white rounded-2xl text-lg font-black shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_20%] hover:bg-[oklch(45%_0.245_262.881)] transition-all active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        <Save className="w-5 h-5" />
                        {loading ? 'Creating...' : 'Create User Account'}
                    </button>
                </form>
            </div>
        </div>
    );
}