import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Send, Bot, User, Plus, MessageSquare, Trash2 } from 'lucide-react';
import { chatAPI, chatbotsAPI, documentsAPI } from '../services/api';
import ReactMarkdown from 'react-markdown';

export default function Chat() {
    const { id: chatbotId } = useParams();
    const [bot, setBot] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const [hasKnowledgeBase, setHasKnowledgeBase] = useState(false);
    const [conversationId, setConversationId] = useState(null);
    const [conversations, setConversations] = useState([]);
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [useStreaming, setUseStreaming] = useState(true);

    useEffect(() => {
        const loadBot = async () => {
            try {
                const res = await chatbotsAPI.getById(chatbotId);
                setBot(res.data);
                
                // Check if bot has knowledge base documents
                try {
                    const docsRes = await documentsAPI.getAll({ chatbot_id: chatbotId });
                    const indexedDocs = docsRes.data.filter(doc => doc.status === 'indexed');
                    setHasKnowledgeBase(indexedDocs.length > 0);
                } catch (docErr) {
                    console.log('Could not check knowledge base:', docErr);
                }
            } catch (err) {
                const detail = err.response?.data?.detail || 'Failed to load chatbot';
                setError(detail);
            }
        };
        loadBot();
    }, [chatbotId]);

    // Load conversations for this chatbot
    useEffect(() => {
        const loadConversations = async () => {
            try {
                setLoadingConversations(true);
                const res = await chatAPI.getConversations();
                // Filter conversations for this chatbot and sort newest first
                const filtered = res.data
                    .filter(conv => conv.chatbot_id === chatbotId)
                    .sort((a, b) => {
                        const dateA = new Date(a.updated_at || a.created_at);
                        const dateB = new Date(b.updated_at || b.created_at);
                        return dateB - dateA; // Newest first
                    });
                setConversations(filtered);
            } catch (err) {
                console.log('Could not load conversations:', err);
            } finally {
                setLoadingConversations(false);
            }
        };
        loadConversations();
    }, [chatbotId]);

    // Load messages when conversation is selected
    const loadConversationMessages = async (convId) => {
        try {
            setConversationId(convId);
            const res = await chatAPI.getMessages(convId);
            const formattedMessages = res.data.map((msg, idx) => ({
                id: `${msg._id || idx}`,
                role: msg.role,
                text: msg.content,
                time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }));
            setMessages(formattedMessages);
        } catch (err) {
            console.log('Could not load messages:', err);
            setError('Failed to load conversation history');
        }
    };

    const startNewConversation = () => {
        setConversationId(null);
        setMessages([]);
        setError('');
    };

    const generateConversationTitle = (messages) => {
        // Get first user message
        const firstUserMessage = messages.find(msg => msg.role === 'user');
        if (!firstUserMessage) return 'New Conversation';
        
        // Take first 40 characters of the message
        const title = firstUserMessage.content || firstUserMessage.text || 'New Conversation';
        return title.length > 40 ? title.substring(0, 40) + '...' : title;
    };

    const deleteConversation = async (convId, e) => {
        e.stopPropagation();
        if (!confirm('Delete this conversation?')) return;
        
        try {
            await chatAPI.deleteConversation(convId);
            setConversations(prev => prev.filter(c => c._id !== convId));
            if (conversationId === convId) {
                startNewConversation();
            }
        } catch (err) {
            console.log('Could not delete conversation:', err);
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || sending) return;
        setError('');
        const userMessage = {
            id: `${Date.now()}-user`,
            role: 'user',
            text: input.trim(),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, userMessage]);
        
        const botMessageId = `${Date.now()}-bot`;
        const botMessage = {
            id: botMessageId,
            role: 'bot',
            text: '',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, botMessage]);
        
        setInput('');
        setSending(true);
        
        if (useStreaming) {
            await sendMessageStreaming(userMessage, botMessageId);
        } else {
            await sendMessageNormal(userMessage, botMessageId);
        }
    };

    const sendMessageNormal = async (userMessage, botMessageId) => {
        try {
            const res = await chatAPI.sendMessage(chatbotId, { 
                message: userMessage.text,
                conversation_id: conversationId 
            });
            const botReply = res.data?.message || res.data?.response || res.data?.answer || 'Received.';
            const newConvId = res.data?.conversation_id;
            if (newConvId && !conversationId) {
                setConversationId(newConvId);
                const convRes = await chatAPI.getConversations();
                const filtered = convRes.data.filter(conv => conv.chatbot_id === chatbotId);
                setConversations(filtered);
            }
            setMessages((prev) => prev.map(msg => 
                msg.id === botMessageId 
                    ? { ...msg, text: botReply }
                    : msg
            ));
        } catch (err) {
            console.error('Send error:', err);
            const detail = err.response?.data?.detail || err.message || 'Failed to send message';
            setError(detail);
            setMessages((prev) => prev.map(msg => 
                msg.id === botMessageId 
                    ? { ...msg, text: 'Sorry, I could not process that message.' }
                    : msg
            ));
        } finally {
            setSending(false);
        }
    };

    const sendMessageStreaming = async (userMessage, botMessageId) => {
        try {
            const response = await chatAPI.sendMessageStream(chatbotId, {
                message: userMessage.text,
                conversation_id: conversationId
            });
            
            if (!response.ok) {
                throw new Error('Failed to send message');
            }
            
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullText = '';
            let buffer = '';
            let newConvId = null;
            
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; // Keep incomplete line in buffer
                
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            console.log('Received:', data);
                            
                            if (data.type === 'conversation_id') {
                                newConvId = data.conversation_id;
                                if (newConvId && !conversationId) {
                                    setConversationId(newConvId);
                                }
                            } else if (data.type === 'content') {
                                fullText += data.content;
                                setMessages((prev) => prev.map(msg => 
                                    msg.id === botMessageId 
                                        ? { ...msg, text: fullText }
                                        : msg
                                ));
                            } else if (data.type === 'error') {
                                setError(data.error);
                                setMessages((prev) => prev.map(msg => 
                                    msg.id === botMessageId 
                                        ? { ...msg, text: 'Sorry, I could not process that message.' }
                                        : msg
                                ));
                            } else if (data.type === 'done') {
                                console.log('Stream completed');
                            }
                        } catch (e) {
                            console.log('Parse error:', e, 'Line:', line);
                        }
                    }
                }
            }
            
            // Reload conversations after stream completes
            if (newConvId && !conversationId) {
                try {
                    const res = await chatAPI.getConversations();
                    const filtered = res.data
                        .filter(conv => conv.chatbot_id === chatbotId)
                        .sort((a, b) => {
                            const dateA = new Date(a.updated_at || a.created_at);
                            const dateB = new Date(b.updated_at || b.created_at);
                            return dateB - dateA;
                        });
                    setConversations(filtered);
                } catch (err) {
                    console.log('Failed to reload conversations:', err);
                }
            }
        } catch (err) {
            console.error('Stream error:', err);
            const detail = err.message || 'Failed to send message';
            setError(detail);
            setMessages((prev) => prev.map(msg => 
                msg.id === botMessageId 
                    ? { ...msg, text: 'Sorry, I could not process that message.' }
                    : msg
            ));
        } finally {
            setSending(false);
        }
    };

    const title = useMemo(() => bot?.name || 'Chatbot', [bot]);
    const subtitle = useMemo(() => bot?.role || 'AI Assistant', [bot]);

    return (
        <div className="h-screen w-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 flex overflow-hidden">
            {/* Conversations Sidebar */}
            <div className="w-80 bg-white/80 backdrop-blur-xl border-r border-slate-200/50 flex flex-col shadow-2xl">
                <div className="px-4 py-6 border-b border-slate-200/50">
                    <button 
                        onClick={startNewConversation}
                        className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-500/30 active:scale-95"
                    >
                        <Plus size={20} strokeWidth={2.5} />
                        New Chat
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
                    {loadingConversations ? (
                        <div className="text-center text-slate-400 text-sm py-8 font-medium">Loading...</div>
                    ) : conversations.length === 0 ? (
                        <div className="text-center text-slate-400 text-sm py-8 font-medium">No conversations yet</div>
                    ) : (
                        conversations.map((conv) => (
                            <div
                                key={conv._id}
                                onClick={() => loadConversationMessages(conv._id)}
                                className={`group relative p-4 rounded-2xl cursor-pointer transition-all ${
                                    conversationId === conv._id
                                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30'
                                        : 'bg-slate-50/50 hover:bg-slate-100 text-slate-900 hover:shadow-md'
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    <MessageSquare size={18} className="mt-0.5 shrink-0" strokeWidth={2.5} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold truncate">
                                            {conv.title || 'New Conversation'}
                                        </p>
                                        <p className={`text-xs mt-1.5 font-medium ${
                                            conversationId === conv._id ? 'text-blue-100' : 'text-slate-500'
                                        }`}>
                                            {conv.updated_at ? new Date(conv.updated_at).toLocaleDateString() : 'Just now'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={(e) => deleteConversation(conv._id, e)}
                                        className={`opacity-0 group-hover:opacity-100 p-1.5 rounded-lg transition-all ${
                                            conversationId === conv._id 
                                                ? 'hover:bg-white/20' 
                                                : 'hover:bg-red-500 hover:text-white'
                                        }`}
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col bg-white/50 backdrop-blur-sm overflow-hidden">
                {/* Chat Header */}
                <div className="px-8 py-6 border-b border-slate-200/50 bg-white/80 backdrop-blur-xl shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                            <Bot size={28} className="text-white" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-900 text-xl leading-none">{title}</h3>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                <p className="text-sm font-semibold text-slate-600">{subtitle}</p>
                                {hasKnowledgeBase && (
                                    <span className="text-xs font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                                        📚 Knowledge Base
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-8 py-8 space-y-6">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                        <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-3xl flex items-center justify-center">
                            <MessageSquare size={40} className="text-blue-600" strokeWidth={2} />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2">Start a conversation</h3>
                            <p className="text-slate-500 font-medium">Ask me anything!</p>
                        </div>
                    </div>
                )}
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex items-start gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
                            msg.role === 'user' 
                                ? 'bg-gradient-to-br from-blue-600 to-indigo-600 shadow-blue-500/30' 
                                : 'bg-gradient-to-br from-slate-700 to-slate-900 shadow-slate-500/30'
                        }`}>
                            {msg.role === 'user' ? <User size={20} className="text-white" strokeWidth={2.5} /> : <Bot size={20} className="text-white" strokeWidth={2.5} />}
                        </div>
                        <div className="space-y-2" style={{ maxWidth: '75%' }}>
                            <div className={`inline-block px-6 py-4 rounded-3xl text-[15px] font-medium leading-relaxed shadow-lg ${
                                msg.role === 'user' 
                                    ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-tr-md shadow-blue-500/20' 
                                    : 'bg-white/90 text-slate-900 border border-slate-200/50 rounded-tl-md shadow-slate-200/50'
                            }`}>
                                {msg.text ? (
                                    msg.role === 'bot' ? (
                                        <ReactMarkdown
                                            components={{
                                                p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                                                ul: ({node, ...props}) => <ul className="mb-2 ml-4 list-disc space-y-1" {...props} />,
                                                ol: ({node, ...props}) => <ol className="mb-2 ml-4 list-decimal space-y-1" {...props} />,
                                                li: ({node, ...props}) => <li className="leading-relaxed" {...props} />,
                                                strong: ({node, ...props}) => <strong className="font-bold text-slate-900" {...props} />,
                                                em: ({node, ...props}) => <em className="italic" {...props} />,
                                                code: ({node, inline, ...props}) => 
                                                    inline ? (
                                                        <code className="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded text-sm font-mono" {...props} />
                                                    ) : (
                                                        <code className="block px-3 py-2 bg-slate-100 text-slate-800 rounded-lg text-sm font-mono overflow-x-auto" {...props} />
                                                    ),
                                            }}
                                        >
                                            {msg.text}
                                        </ReactMarkdown>
                                    ) : (
                                        msg.text
                                    )
                                ) : (
                                    <span className="text-slate-400 italic">Thinking...</span>
                                )}
                            </div>
                            <p className={`text-xs font-semibold ${
                                msg.role === 'user' ? 'text-right text-slate-400' : 'text-left text-slate-400'
                            }`}>
                                {msg.time}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Error banner */}
            {error && (
                <div className="px-8 py-4 bg-red-50/90 backdrop-blur-sm border-t border-red-200/50 text-sm font-semibold text-red-700 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></div>
                    {error}
                </div>
            )}

            {/* Input Area */}
            <div className="px-6 py-5 bg-white border-t border-slate-200/50">
                <div className="max-w-5xl mx-auto">
                    <form
                        className="relative"
                        onSubmit={(e) => {
                            e.preventDefault();
                            sendMessage();
                        }}
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type your message..."
                            autoFocus
                            className="w-full bg-white border-2 border-slate-200 rounded-3xl pl-6 pr-20 py-4 text-base font-medium outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={sending}
                        />
                        <button
                            type="submit"
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg shadow-blue-500/30 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={sending || !input.trim()}
                        >
                            <Send size={22} strokeWidth={2.5} />
                        </button>
                    </form>
                </div>
            </div>
            </div>
        </div>
    );
}
