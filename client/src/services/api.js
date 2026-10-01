import axios from 'axios';

const API_URL = 'http://localhost:8000/api/v1';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth APIs
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => {
        // Server expects Form data with username and password fields
        const formData = new FormData();
        formData.append('username', data.email || data.username);
        formData.append('password', data.password);
        return api.post('/auth/login', formData, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
    },
    logout: () => api.post('/auth/logout'),
    getCurrentUser: () => api.get('/auth/me'),
    refreshToken: (refreshToken) => api.post('/auth/refresh', { refresh_token: refreshToken }),
};

// Users APIs
export const usersAPI = {
    getAll: (params) => api.get('/users/', { params }),
    getById: (id) => api.get(`/users/${id}`),
    create: (data) => api.post('/users/', data),
    update: (id, data) => api.put(`/users/${id}`, data),
    delete: (id) => api.delete(`/users/${id}`),
    getStats: () => api.get('/users/stats/summary'),
};

// Chatbots APIs
export const chatbotsAPI = {
    getAll: (params) => api.get('/chatbots/', { params }),
    getById: (id) => api.get(`/chatbots/${id}`),
    create: (data) => api.post('/chatbots/', data),
    update: (id, data) => api.put(`/chatbots/${id}`, data),
    delete: (id) => api.delete(`/chatbots/${id}`),
    getStats: () => api.get('/chatbots/stats/summary'),
};

// Chat APIs
export const chatAPI = {
    sendMessage: (chatbotId, data) => api.post(`/chat/${chatbotId}`, data),
    sendMessageStream: async (chatbotId, data) => {
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_URL}/chat/${chatbotId}/stream`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return response;
    },
    getConversations: (params) => api.get('/chat/conversations', { params }),
    getMessages: (conversationId) => api.get(`/chat/conversations/${conversationId}/messages`),
    deleteConversation: (conversationId) => api.delete(`/chat/conversations/${conversationId}`),
};

// Documents APIs
export const documentsAPI = {
    getAll: (params) => api.get('/documents/', { params }),
    getById: (id) => api.get(`/documents/${id}`),
    upload: (formData) => api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    delete: (id) => api.delete(`/documents/${id}`),
    download: async (id, filename = 'document.pdf') => {
        const response = await api.get(`/documents/download/${id}`, {
            responseType: 'blob'
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    },
    getStats: () => api.get('/documents/stats/summary'),
};

// Dashboard APIs
export const dashboardAPI = {
    getStats: () => api.get('/dashboard/stats'),
    getChatActivity: () => api.get('/dashboard/chat-activity'),
    getBotDistribution: () => api.get('/dashboard/bot-distribution'),
    getRecentActivity: (limit) => api.get('/dashboard/recent-activity', { params: { limit } }),
};

export default api;
