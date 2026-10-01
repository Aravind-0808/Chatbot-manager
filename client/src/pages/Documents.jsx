import { useEffect, useState } from 'react';
import { FileText, Search, MoreHorizontal, CheckCircle2, Clock, Trash2, Download, AlertCircle, Eye } from 'lucide-react';
import { documentsAPI } from '../services/api';

const statusMeta = {
    indexed: { icon: CheckCircle2, className: 'text-[oklch(54.6%_0.245_262.881)]', label: 'Indexed' },
    syncing: { icon: Clock, className: 'text-amber-500', label: 'Syncing' },
    pending: { icon: AlertCircle, className: 'text-slate-400', label: 'Pending' }
};

const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '—';
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    return `${mb.toFixed(1)} MB`;
};

export default function Documents() {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(null);

    useEffect(() => {
        fetchDocuments();
    }, []);

    const fetchDocuments = async () => {
        try {
            const response = await documentsAPI.getAll();
            setDocuments(response.data || []);
        } catch (error) {
            console.error('Failed to fetch documents', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (docId, docName) => {
        if (!confirm(`Are you sure you want to delete "${docName}"? This action cannot be undone.`)) {
            return;
        }

        try {
            setDeleting(docId);
            await documentsAPI.delete(docId);
            await fetchDocuments();
        } catch (error) {
            console.error('Failed to delete document:', error);
            alert('Failed to delete document. Please try again.');
        } finally {
            setDeleting(null);
        }
    };

    const handleDownload = async (docId, filename) => {
        try {
            await documentsAPI.download(docId, filename);
        } catch (error) {
            console.error('Failed to download document:', error);
            alert('Failed to download document.');
        }
    };

    const handleView = (docId) => {
        // Open document in new tab for viewing with token authentication
        const token = localStorage.getItem('access_token');
        const API_URL = 'http://localhost:8000/api/v1';
        window.open(`${API_URL}/documents/download/${docId}?token=${token}`, '_blank');
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight text-black">Documents</h1>
                    <p className="text-slate-700 mt-1 font-medium">Knowledge base files for your AI agents.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[oklch(54.6%_0.245_262.881)] transition-colors" />
                        <input
                            type="text"
                            placeholder="Search files..."
                            className="w-full md:w-64 bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[oklch(54.6%_0.245_262.881)] shadow-sm transition-all"
                        />
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
                {loading ? (
                    <div className="py-16 text-center">
                        <div className="w-16 h-16 border-4 border-[oklch(54.6%_0.245_262.881)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-slate-600 font-medium">Loading documents...</p>
                    </div>
                ) : documents.length === 0 ? (
                    <div className="py-16 text-center">
                        <FileText className="w-14 h-14 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-600 font-medium">No documents uploaded yet</p>
                        <p className="text-slate-400 text-sm font-medium">Upload documents to power your chatbots.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100">
                                    <th className="px-8 py-5 text-[11px] font-black uppercase text-slate-600 tracking-[0.1em] text-left">Document Name</th>
                                    <th className="px-8 py-5 text-[11px] font-black uppercase text-slate-600 tracking-[0.1em] text-left">Assigned Bot</th>
                                    <th className="px-8 py-5 text-[11px] font-black uppercase text-slate-600 tracking-[0.1em] text-left">Status</th>
                                    <th className="px-8 py-5 text-[11px] font-black uppercase text-slate-600 tracking-[0.1em] text-left">File Size</th>
                                    <th className="px-8 py-5 text-[11px] font-black uppercase text-slate-600 tracking-[0.1em] text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {documents.map((doc) => {
                                    const statusKey = (doc.status || 'pending').toLowerCase();
                                    const meta = statusMeta[statusKey] || statusMeta.pending;
                                    const StatusIcon = meta.icon;
                                    return (
                                        <tr key={doc._id} className="group hover:bg-slate-50/50 transition-all duration-200">
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-[oklch(95%_0.05_262.881)] border border-[oklch(90%_0.05_262.881)] text-[oklch(54.6%_0.245_262.881)] flex items-center justify-center shrink-0">
                                                        <FileText size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-sm text-black group-hover:text-[oklch(54.6%_0.245_262.881)] transition-colors uppercase tracking-tight">{doc.filename || doc.name}</p>
                                                        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mt-0.5">{doc.created_at ? new Date(doc.created_at).toLocaleDateString() : '—'}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className="text-sm font-bold text-slate-900">{doc.chatbot_name || doc.chatbot_id || 'Unassigned'}</span>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-2">
                                                    <StatusIcon size={16} className={meta.className} />
                                                    <span className={`text-xs font-bold ${meta.className}`}>{meta.label}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className="text-xs font-bold text-slate-500 tracking-tight">{formatSize(doc.size_bytes)}</span>
                                            </td>
                                            <td className="px-8 py-6 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button 
                                                        onClick={() => handleView(doc._id)}
                                                        className="p-2 bg-green-50 hover:bg-green-100 text-green-600 hover:text-green-800 rounded-lg transition-all"
                                                        title="View document"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDownload(doc._id, doc.filename || doc.name)}
                                                        className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-800 rounded-lg transition-all"
                                                        title="Download document"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDelete(doc._id, doc.filename || doc.name)}
                                                        disabled={deleting === doc._id}
                                                        className="p-2 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-800 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                                        title="Delete document"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
