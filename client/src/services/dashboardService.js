/**
 * Mock API Service for the Dashboard
 * In a real application, these would be fetch/axios calls to your backend.
 */

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const DashboardService = {
    getStats: async () => {
        await delay(800);
        return [
            { id: 1, label: "Active Chats", value: "1,284", change: "+12.5%", trend: "up", icon: "MessagesSquare" },
            { id: 2, label: "User Growth", value: "8,432", change: "+5.2%", trend: "up", icon: "Users" },
            { id: 3, label: "Response Time", value: "1.4s", change: "-0.2s", trend: "down", icon: "Zap" },
            { id: 4, label: "Satisfaction", value: "98%", change: "+1.2%", trend: "up", icon: "Heart" },
        ];
    },

    getRecentConversations: async () => {
        await delay(1200);
        return [
            { id: 1, user: "Alex Rivera", message: "How do I upgrade my plan?", time: "2m ago", status: "active" },
            { id: 2, user: "Sarah Chen", message: "The bot is not responding correctly to French.", time: "15m ago", status: "pending" },
            { id: 3, user: "Michael Scott", message: "That's what she said!", time: "1h ago", status: "closed" },
        ];
    },

    getAnalyticsData: async () => {
        await delay(1000);
        return [
            { name: "Jan", chats: 400, users: 240 },
            { name: "Feb", chats: 300, users: 139 },
            { name: "Mar", chats: 200, users: 980 },
            { name: "Apr", chats: 278, users: 390 },
            { name: "May", chats: 189, users: 480 },
            { name: "Jun", chats: 239, users: 380 },
            { name: "Jul", chats: 349, users: 430 },
        ];
    }
};
