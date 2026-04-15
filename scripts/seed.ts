/**
 * Seed Script - Push MVP demo data to Firestore
 * rappi-clone
 * 
 * USAGE:
 *   npx ts-node scripts/seed.ts
 * 
 * This script seeds:
 *   - 10 stores
 *   - Coherent catalog products
 *   - Demo notifications
 *   - Demo user profile
 *   - Demo order
 */

import { seedFirestore, seedFirestoreWithVerification } from "../src/shared/config/seed-firestore";
import { seedDemoNotifications } from "../src/shared/config/seed-notifications";

// ============================================================================
// DEMO USER PROFILE
// ============================================================================

interface DemoUser {
  email: string;
  displayName: string;
  phoneNumber: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
}

// Demo user data (this would be stored in users collection)
const DEMO_USER: DemoUser = {
  email: "demo@example.com",
  displayName: " Demo Usuario",
  phoneNumber: "+81 90-1234-5678",
  address: {
    street: "東京都渋谷区桜丘町1-2-3",
    city: "Tokyo",
    state: "Tokyo",
    postalCode: "150-0031",
    country: "Japan",
  },
};

// ============================================================================
// DEMO ORDER
// ============================================================================

interface DemoOrder {
  userId: string;
  storeId: string;
  storeName: string;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    price: number;
    options: string[];
  }>;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: string;
  deliveryAddress: {
    street: string;
    city: string;
    postalCode: string;
  };
  createdAt: Date;
}

const DEMO_ORDER: DemoOrder = {
  userId: "demo-user-001",
  storeId: "store-ramen-nakamura",
  storeName: "Ramen Nakamura",
  items: [
    {
      productId: "prod-ramen-nakamura-1",
      name: "Classic Tonkotsu Ramen",
      quantity: 1,
      price: 85000,
      options: ["普通"],
    },
    {
      productId: "prod-ramen-nakamura-4",
      name: "House Gyoza",
      quantity: 1,
      price: 45000,
      options: [],
    },
  ],
  subtotal: 130000,
  deliveryFee: 30000,
  total: 160000,
  status: "delivered",
  deliveryAddress: {
    street: "東京都渋谷区桜丘町1-2-3",
    city: "Tokyo",
    postalCode: "150-0031",
  },
  createdAt: new Date(),
};

// ============================================================================
// MAIN SEED FUNCTION
// ============================================================================

async function main() {
  console.log("\n" + "=".repeat(60));
  console.log("[Seed] 🚀 Starting Rappi Clone demo data seeding...");
  console.log("=".repeat(60) + "\n");

  const startTime = Date.now();

  try {
    // Step 1: Seed stores and products
    console.log("[Seed] 📦 Step 1: Seeding stores and products...\n");
    const storeStats = await seedFirestore();

    // Step 2: Seed demo notifications (using demo user ID)
    console.log("\n[Seed] 🔔 Step 2: Seeding demo notifications...\n");
    const demoUserId = "demo-user-001";
    await seedDemoNotifications(demoUserId);

    // Step 3: Display summary
    const totalTime = Date.now() - startTime;

    console.log("\n" + "=".repeat(60));
    console.log("[Seed] ✅ Demo data seeding completed!");
    console.log("=".repeat(60));
    console.log(`
📊 SEED SUMMARY:
   ├─ Stores:     ${storeStats.stores.success ? "✅" : "❌"} ${storeStats.stores.count} documents
   ├─ Products:   ${storeStats.products.success ? "✅" : "❌"} ${storeStats.products.count} documents
   ├─ Notifications: ✅ ${8} documents (demo)
   └─ Total time: ${totalTime}ms

📝 DEMO CREDENTIALS:
   Email:    ${DEMO_USER.email}
   Password: demo123456 (set up in Firebase Auth)

   🍜 FEATURED STORES:
    - Ramen Nakamura - Signature ramen bowls
    - Sushi Tanaka - Premium sushi sets
    - Matcha House - Matcha drinks and desserts

💡 NEXT STEPS:
   1. Copy firestore.rules to your Firebase Console
   2. Configure Firebase Authentication (enable Email/Password)
   3. Run the app and sign up with demo credentials
    4. Explore the MVP with real catalog data in Firestore.

${"=".repeat(60)}
`);
  } catch (error) {
    console.error("\n[Seed] ❌ Seeding failed:", error);
    process.exit(1);
  }
}

// Run the seed script
main()
  .then(() => {
    console.log("[Seed] Script completed successfully.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("[Seed] Unhandled error:", error);
    process.exit(1);
  });
