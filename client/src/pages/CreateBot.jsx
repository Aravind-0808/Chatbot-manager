import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bot, UploadCloud, CheckCircle2 } from 'lucide-react';
import { chatbotsAPI, documentsAPI } from '../services/api';

export default function CreateBot() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        name: '',
        role: '',
        description: '',
        system_prompt: '',
    });
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadedDoc, setUploadedDoc] = useState(null);
    const [createdBotId, setCreatedBotId] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setSaving(true);
        try {
            const botRes = await chatbotsAPI.create({
                name: form.name,
                role: form.role,
                description: form.description,
                system_prompt: form.system_prompt,
            });
            const chatbotId = botRes.data?._id || botRes.data?.id;
            setCreatedBotId(chatbotId);

            if (file && chatbotId) {
                setUploading(true);
                setSuccess('Chatbot created! Uploading knowledge base...');
                const formData = new FormData();
                formData.append('file', file);
                formData.append('chatbot_id', chatbotId);
                try {
                    const uploadRes = await documentsAPI.upload(formData);
                    setUploadedDoc(uploadRes.data);
                    
                    // Check if document was indexed successfully
                    if (uploadRes.data.status === 'indexed') {
                        setSuccess('Chatbot created and knowledge base indexed! Ready to chat.');
                        setTimeout(() => {
                            window.open(`/chat/${chatbotId}`, '_blank');
                            navigate('/chatbots');
                        }, 1500);
                    } else if (uploadRes.data.status === 'failed') {
                        setError('Knowledge base upload failed. Bot created without knowledge base.');
                        setTimeout(() => navigate('/chatbots'), 2000);
                    } else {
                        setSuccess('Chatbot created. Knowledge base is being processed...');
                        setTimeout(() => {
                            window.open(`/chat/${chatbotId}`, '_blank');
                            navigate('/chatbots');
                        }, 1500);
                    }
                } catch (uploadErr) {
                    const detail = uploadErr.response?.data?.detail || 'Bot created, but upload failed';
                    setError(detail);
                    setTimeout(() => navigate('/chatbots'), 2000);
                } finally {
                    setUploading(false);
                }
            } else {
                setSuccess('Chatbot created successfully (no knowledge base)');
                setTimeout(() => navigate('/chatbots'), 1000);
            }
        } catch (err) {
            const detail = err.response?.data?.detail || 'Failed to create chatbot';
            setError(detail);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-8">
            <NavLink to="/chatbots" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-[oklch(54.6%_0.245_262.881)] transition-colors">
                <ArrowLeft className="w-4 h-4" />
                Back to Chatbots
            </NavLink>

            <div className="bg-white rounded-[2rem] border border-slate-100 p-10 shadow-xl shadow-slate-200/20">
                <div className="mb-10 text-center">
                    <div className="w-16 h-16 bg-[oklch(54.6%_0.245_262.881)] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_30%]">
                        <Bot className="text-white w-8 h-8" />
                    </div>
                    <h1 className="font-extrabold text-black">New Chatbot</h1>
                    <p className="text-slate-600 mt-2 font-medium">Define purpose, prompt, and optional knowledge PDF.</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm font-medium text-red-800">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-sm font-medium text-green-800">
                        {success}
                    </div>
                )}

                <form className="space-y-8" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Chatbot Name</label>
                            <input
                                type="text"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="e.g. Finance Wizard"
                                required
                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-black uppercase text-slate-500 tracking-widest px-1">Core Role</label>
                            <input
                                type="text"
                                value={form.role}
                                onChange={(e) => setForm({ ...form, role: e.target.value })}
                                placeholder="e.g. Sales Specialist"
                                required
                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-black uppercase text-slate-600 tracking-widest px-1">Training Instructions (system prompt)</label>
                        <textarea
                            rows="4"
                            value={form.system_prompt}
                            onChange={(e) => setForm({ ...form, system_prompt: e.target.value })}
                            placeholder="Give your chatbot a persona and specific goals..."
                            required
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black resize-none"
                        ></textarea>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-black uppercase text-slate-600 tracking-widest px-1">Description</label>
                        <textarea
                            rows="3"
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Short summary for teammates"
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 outline-none focus:border-[oklch(54.6%_0.245_262.881)] focus:bg-white transition-all font-medium text-black resize-none"
                        ></textarea>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-black uppercase text-slate-600 tracking-widest px-1">Upload Knowledge Base (PDF)</label>
                            {uploadedDoc && <span className="text-xs font-bold text-green-600">Uploaded: {uploadedDoc.filename || uploadedDoc.name || 'PDF'}</span>}
                        </div>
                        <label className="border-2 border-dashed border-slate-200 rounded-3xl p-6 text-center hover:border-[oklch(54.6%_0.245_262.881)] transition-colors cursor-pointer group bg-slate-50/50 hover:bg-[oklch(95%_0.05_262.881)]">
                            <div className="w-14 h-14 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                                <UploadCloud className="w-6 h-6 text-[oklch(54.6%_0.245_262.881)]" />
                            </div>
                            <p className="font-bold text-black">Choose a PDF</p>
                            <p className="text-xs text-slate-600 mt-1 font-bold">Max size: 10MB</p>
                            <input
                                type="file"
                                accept="application/pdf"
                                className="hidden"
                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                            />
                        </label>
                        {file && (
                            <div className="flex items-center justify-between text-sm bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                                <span className="font-medium text-slate-700 truncate">{file.name}</span>
                                <span className="text-xs font-semibold text-slate-500">Will upload after bot is created</span>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-4 bg-[oklch(54.6%_0.245_262.881)] text-white rounded-2xl text-lg font-black shadow-lg shadow-[oklch(54.6%_0.245_262.881)_/_20%] hover:bg-[oklch(45%_0.245_262.881)] transition-all active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        <CheckCircle2 className="w-5 h-5" />
                        {saving ? 'Creating...' : 'Initialize Chatbot'}
                    </button>
                </form>
            </div>
        </div>
    );
}
