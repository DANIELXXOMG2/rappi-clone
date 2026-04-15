/**
 * Seed Notifications Script
 * rappi-clone - Push demo notification data to Firestore
 * 
 * This creates demo notifications for testing the notifications feature.
 * Notifications are created per user in: users/{userId}/notifications
 * 
 * USAGE:
 *   Run this tooling manually after creating a real user in Firebase.
 *   Do NOT use this as a runtime fallback from app screens.
 */

import { collection, addDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "./firebase";
import type { NotificationType, NotificationData } from "../../entities/notification/types";

// ============================================================================
// TYPES
// ============================================================================

export interface DemoNotification {
  type: NotificationType;
  title: string;
  body: string;
  data?: NotificationData;
  isRead: boolean;
  createdAtOffset: number; // minutes ago (negative = future)
}

// ============================================================================
// DEMO NOTIFICATIONS DATA
// ============================================================================

export const DEMO_NOTIFICATIONS: DemoNotification[] = [
  // Order notifications
  {
    type: "order_update",
    title: "📦 Orden recibida",
    body: "Tu pedido de Ramen Nakamura fue recibido.",
    data: { orderId: "demo-order-1" },
    isRead: false,
    createdAtOffset: -5, // 5 minutes ago
  },
  {
    type: "delivery",
    title: "🚴 En camino",
    body: "Tu pedido está en camino a tu ubicación",
    data: { orderId: "demo-order-2" },
    isRead: false,
    createdAtOffset: -45, // 45 minutes ago
  },
  {
    type: "delivery",
    title: "🎉 Entregado",
    body: "¡Disfruta tu comida! Tu pedido ha sido entregado.",
    data: { orderId: "demo-order-3" },
    isRead: true,
    createdAtOffset: -120, // 2 hours ago
  },
  
  // Promotion notifications
  {
    type: "promotion",
    title: "🎌 Oferta especial",
    body: "20% de descuento en sushi hoy. ¡Solo para ti!",
    isRead: false,
    createdAtOffset: -60, // 1 hour ago
  },
  {
    type: "promotion",
    title: "🗾 Nuevo cupón",
    body: "Tienes un cupón de ¥500 disponible. ¡Úsalo ahora!",
    isRead: false,
    createdAtOffset: -180, // 3 hours ago
  },
  {
    type: "promotion",
    title: "🍜 Descuento flash",
    body: "2x1 en ramen este fin de semana",
    isRead: true,
    createdAtOffset: -1440, // 1 day ago
  },
  
  // System notifications
  {
    type: "system",
    title: "🔔 Bienvenido a Rappi Clone",
    body: "Gracias por unirte. ¡Disfruta de la mejor experiencia de delivery!",
    isRead: true,
    createdAtOffset: -10080, // 1 week ago
  },
  
  // Delivery notifications
  {
    type: "delivery",
    title: "🏍️ Repartidor ha recogido",
    body: "El repartidor retiro tu pedido de Sushi Tanaka.",
    data: { orderId: "demo-order-4" },
    isRead: true,
    createdAtOffset: -720, // 12 hours ago
  },
];

// ============================================================================
// SEED FUNCTION
// ============================================================================

/**
 * Seed demo notifications for a user from development tooling only.
 * 
 * @param userId - The user ID to seed notifications for
 * @returns Number of notifications created
 */
export async function seedDemoNotifications(userId: string): Promise<number> {
  console.log(`[SeedNotifications] Seeding demo notifications for user: ${userId}`);
  
  const notificationsRef = collection(db, "users", userId, "notifications");
  let count = 0;
  
  for (const notification of DEMO_NOTIFICATIONS) {
    try {
      // Calculate createdAt based on offset
      const createdAt = new Date();
      createdAt.setMinutes(createdAt.getMinutes() + notification.createdAtOffset);
      
      await addDoc(notificationsRef, {
        userId,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        data: notification.data || null,
        isRead: notification.isRead,
        createdAt: Timestamp.fromDate(createdAt),
      });
      
      count++;
      console.log(`[SeedNotifications] Added: ${notification.title}`);
    } catch (error) {
      console.error(`[SeedNotifications] Error adding notification:`, error);
    }
  }
  
  console.log(`[SeedNotifications] Seeded ${count} demo notifications`);
  return count;
}

/**
 * Seed all demo data (stores, products, notifications) from a local script.
 */
export async function seedAllDemoData(userId: string): Promise<{
  stores: number;
  products: number;
  notifications: number;
}> {
  console.log("[SeedDemo] Seeding all demo data...");
  
  // Import and call the main seed function
  const { seedFirestore } = await import("./seed-firestore");
  
  const stats = await seedFirestore();
  
  const notificationsCount = await seedDemoNotifications(userId);
  
  return {
    stores: stats.stores.count,
    products: stats.products.count,
    notifications: notificationsCount,
  };
}

export default seedDemoNotifications;
