import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  mockNotifications,
  type NotificationItem,
} from "../../shared/data/mockData";

interface NotificationStore {
  notifications: NotificationItem[];
  addNotification: (notification: NotificationItem) => void;
  removeNotification: (id: number) => void;
  markAsRead: (id: number) => void;
  markAllAsRead: () => void;
  getUnreadCount: () => number;
  clearAllNotifications: () => void;
}

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set, get) => ({
      notifications: [], // 빈 배열로 시작

      addNotification: (notification: NotificationItem) => {
        console.log("📝 알림 store에 추가:", notification);
        set((state) => {
          const newNotifications = [notification, ...state.notifications];
          console.log("📝 새로운 알림 목록:", newNotifications);
          return { notifications: newNotifications };
        });
      },

      removeNotification: (id: number) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      },

      markAsRead: (id: number) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          ),
        }));
      },

      markAllAsRead: () => {
        set((state) => ({
          notifications: state.notifications.map((n) => ({
            ...n,
            isRead: true,
          })),
        }));
      },

      getUnreadCount: () => {
        return get().notifications.filter((n) => !n.isRead).length;
      },

      clearAllNotifications: () => {
        console.log("🗑️ 모든 알림 초기화");
        set({ notifications: [] });
      },
    }),
    {
      name: "notification-storage",
    }
  )
);
