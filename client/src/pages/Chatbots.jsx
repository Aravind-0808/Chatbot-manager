import { useState, useEffect } from 'react';
import { Bot, MessageSquare, MoreVertical, Plus, Users, Activity, Trash2 } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { chatbotsAPI } from '../services/api';

export default function Chatbots() {
    const [chatbots, setChatbots] = useState([]);
    const [stats, setStats] = useState({ totalBots: 0, activeUsers: 0, totalMessages: 0 });
    const [loading, setLoading] = useState(true);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [deleting, setDeleting] = useState(null);

    useEffect(() => {
        fetchChatbots();
    }, []);

    const fetchChatbots = async () => {
        try {
            const [botsResponse, statsResponse] = await Promise.all([
                chatbotsAPI.getAll(),
                chatbotsAPI.getStats()
            ]);
            
            setChatbots(botsResponse.data);
            setStats(statsResponse.data);
        } catch (error) {
            console.error('Failed to fetch chatbots:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteBot = async (botId, botName) => {
        const confirmDelete = confirm(
            `Are you sure you want to delete "${botName}"?\n\nThis will permanently delete:\n• The chatbot\n• All conversations\n• All messages\n• All associated documents\n\nThis action cannot be undone.`
        );
        
        if (!confirmDelete) {
            return;
        }

        try {
            setDeleting(botId);
            const response = await chatbotsAPI.delete(botId);
            // Refresh the list
            await fetchChatbots();
            setOpenMenuId(null);
            
            // Show success message with details
            if (response.data.deleted) {
                alert(`Chatbot deleted successfully!\n\nRemoved:\n• 1 Chatbot\n• ${response.data.deleted.conversations} Conversation(s)\n• ${response.data.deleted.documents} Document(s)`);
            }
        } catch (error) {
            console.error('Failed to delete chatbot:', error);
            alert('Failed to delete chatbot. Please try again.');
        } finally {
            setDeleting(null);
        }
    };

    const toggleMenu = (botId) => {
        setOpenMenuId(openMenuId === botId ? null : botId);
    };

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = () => setOpenMenuId(null);
        if (openMenuId) {
            document.addEventListener('click', handleClickOutside);
            return () => document.removeEventListener('click', handleClickOutside);
        }
    }, [openMenuId]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-[oklch(54.6%_0.245_262.881)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-medium">Loading chatbots...</p>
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
                            <Bot className="w-6 h-6 text-[oklch(54.6%_0.245_262.881)]" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold tracking-tight text-black">AI Chatbots</h1>
                            <p className="text-slate-600 font-medium">Manage and monitor all your AI agents.</p>
                        </div>
                    </div>
                    <NavLink to="/create-bot" className="btn-primary flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Create New Bot
                    </NavLink>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                            <Bot className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Total Bots</p>
                            <p className="text-2xl font-extrabold text-black">{stats.total_chatbots || chatbots.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                            <Users className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Active Users</p>
                            <p className="text-2xl font-extrabold text-black">{stats.active_users || 0}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                            <Activity className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase text-slate-500 tracking-widest">Total Messages</p>
                            <p className="text-2xl font-extrabold text-black">{stats.total_conversations || 0}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Chatbots Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {chatbots.length === 0 ? (
                    <div className="col-span-full text-center py-12">
                        <Bot className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-600 font-medium mb-4">No chatbots created yet</p>
                        <NavLink to="/create-bot" className="btn-primary inline-flex items-center gap-2">
                            <Plus className="w-4 h-4" />
                            Create Your First Bot
                        </NavLink>
                    </div>
                ) : (
                    chatbots.map((bot) => (
                        <div key={bot._id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:border-[oklch(54.6%_0.245_262.881)] hover:shadow-lg transition-all duration-200 group relative overflow-hidden">
                            {/* Header with actions */}
                            <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center shadow-lg shadow-slate-200">
                                        <Bot className="text-white w-5 h-5" />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${bot.is_active ? 'bg-green-500' : 'bg-slate-300'}`} />
                                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                            {bot.is_active ? 'Online' : 'Offline'}
                                        </span>
                                    </div>
                                </div>
                                <div className="relative">
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleMenu(bot._id);
                                        }}
                                        className="p-2 text-slate-400 hover:text-black hover:bg-slate-50 rounded-lg transition-all"
                                    >
                                        <MoreVertical className="w-4 h-4" />
                                    </button>
                                    {openMenuId === bot._id && (
                                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-10">
                                            <button
                                                onClick={() => handleDeleteBot(bot._id, bot.name)}
                                                disabled={deleting === bot._id}
                                                className="w-full px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors disabled:opacity-50"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                                {deleting === bot._id ? 'Deleting...' : 'Delete Chatbot'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-6">
                                <div className="mb-6">
                                    <h3 className="font-bold text-black group-hover:text-[oklch(54.6%_0.245_262.881)] transition-colors uppercase tracking-tight text-lg">{bot.name}</h3>
                                    <p className="text-sm font-medium text-slate-600 mt-1">{bot.description || 'AI Assistant'}</p>
                                </div>

                                {/* Action Button */}
                                <a
                                    href={`/chat/${bot._id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full flex items-center justify-center gap-2 py-3 bg-[oklch(95%_0.05_262.881)] text-[oklch(54.6%_0.245_262.881)] rounded-xl text-sm font-bold hover:bg-[oklch(54.6%_0.245_262.881)] hover:text-white transition-all active:scale-95 shadow-sm"
                                >
                                    <MessageSquare className="w-4 h-4" />
                                    Open Chat
                                </a>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
