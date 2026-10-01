import { useState, useEffect } from 'react';
import { User, Mail, Save, Settings as SettingsIcon } from 'lucide-react';
import { authAPI, usersAPI } from '../services/api';

export default function Settings() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        role: ''
    });
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        fetchUserData();
    }, []);

    const fetchUserData = async () => {
        try {
            const response = await authAPI.getCurrentUser();
            setUser(response.data);
            setFormData({
                full_name: response.data.full_name || '',
                email: response.data.email || '',
                role: response.data.role || ''
            });
        } catch (error) {
            console.error('Failed to fetch user data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage({ type: '', text: '' });

        try {
            await usersAPI.update(user._id, {
                full_name: formData.full_name,
                email: formData.email,
                role: formData.role
            });
            
            setMessage({ type: 'success', text: 'Settings updated successfully!' });
            
            // Refresh user data
            await fetchUserData();
        } catch (error) {
            console.error('Failed to update settings:', error);
            setMessage({ 
                type: 'error', 
                text: error.response?.data?.detail || 'Failed to update settings' 
            });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-[oklch(54.6%_0.245_262.881)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-medium">Loading settings...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header Section */}
            <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm">
                <div className="flex items-center gap-4 mb-2">
                    <div className="w-12 h-12 bg-[oklch(95%_0.05_262.881)] rounded-2xl flex items-center justify-center">
                        <SettingsIcon className="w-6 h-6 text-[oklch(54.6%_0.245_262.881)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-extrabold tracking-tight text-black">Account Settings</h1>
                        <p className="text-slate-600 font-medium">Manage your personal information and preferences.</p>
                    </div>
                </div>
            </div>

            {/* Personal Profile - Full Width */}
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-8 py-6 border-b border-slate-50">
                    <h3 className="text-lg font-bold text-black flex items-center gap-3">
                        <User className="w-5 h-5 text-[oklch(54.6%_0.245_262.881)]" />
                        Personal Profile
                    </h3>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-8">
                    {/* Success/Error Message */}
                    {message.text && (
                        <div className={`p-4 rounded-xl text-sm font-medium ${
                            message.type === 'success' 
                                ? 'bg-green-50 border border-green-200 text-green-800' 
                                : 'bg-red-50 border border-red-200 text-red-800'
                        }`}>
                            {message.text}
                        </div>
                    )}

                    {/* Form Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-black uppercase text-slate-600 tracking-[0.15em]">Full Name</label>
                            <input
                                type="text"
                                value={formData.full_name}
                                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all text-black placeholder-slate-400"
                                placeholder="Enter your full name"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-black uppercase text-slate-600 tracking-[0.15em]">Professional Title</label>
                            <input
                                type="text"
                                value={formData.role}
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all text-black placeholder-slate-400"
                                placeholder="Enter your job title"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase text-slate-600 tracking-[0.15em]">Primary Email</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-12 pr-4 py-3 text-sm font-medium outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all text-black placeholder-slate-400"
                                placeholder="Enter your email address"
                            />
                        </div>
                    </div>

                    {/* Save Button */}
                    <div className="pt-6 border-t border-slate-100 flex justify-end">
                        <button 
                            type="submit"
                            disabled={saving}
                            className="flex items-center gap-2 px-8 py-3 bg-[oklch(54.6%_0.245_262.881)] text-white rounded-xl text-sm font-bold hover:bg-[oklch(45%_0.245_262.881)] transition-all shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_20%] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Save size={18} />
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
