/**
 * Seed Firestore Script
 * rappi-clone - Push catalog seed data to Firestore for local/demo environments
 * 
 * USAGE:
 *   1. Ensure Firebase project is configured in app.json or environment
 *   2. Run this file manually from the terminal or from a dedicated script.
 *   3. Do NOT call seedFirestore() from runtime app screens.
 */

import { collection, deleteDoc, doc, getDocs, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { SEED_STORES, SEED_PRODUCTS } from "./seed-data";

// ============================================================================
// TYPES
// ============================================================================

interface SeedResult {
  success: boolean;
  collection: string;
  count: number;
  error?: string;
}

interface SeedStats {
  stores: SeedResult;
  products: SeedResult;
  totalTime: number;
}

// ============================================================================
// UTILITY: Clear existing data
// ============================================================================

async function clearCollection(collectionName: string): Promise<void> {
  const collectionRef = collection(db, collectionName);
  const snapshot = await getDocs(collectionRef);
  
  const deletePromises = snapshot.docs.map((docSnap) =>
    deleteDoc(doc(db, collectionName, docSnap.id))
  );
  
  await Promise.all(deletePromises);
  console.log(`[SeedFirestore] Cleared ${snapshot.size} documents from ${collectionName}`);
}

// ============================================================================
// SEED STORES
// ============================================================================

async function seedStores(): Promise<SeedResult> {
  const startTime = Date.now();
  
  try {
    console.log("[SeedFirestore] Seeding stores...");
    
    await clearCollection("stores");

    let count = 0;

    for (const store of SEED_STORES) {
      await setDoc(doc(db, "stores", store.id), {
        ...store,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      count++;
      console.log(`[SeedFirestore] Added store: ${store.name}`);
    }

    const elapsed = Date.now() - startTime;
    console.log(`[SeedFirestore] Seeded ${count} stores in ${elapsed}ms`);

    return {
      success: true,
      collection: "stores",
      count,
    };
  } catch (error) {
    console.error("[SeedFirestore] Error seeding stores:", error);
    return {
      success: false,
      collection: "stores",
      count: 0,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================================================
// SEED PRODUCTS
// ============================================================================

async function seedProducts(): Promise<SeedResult> {
  const startTime = Date.now();
  
  try {
    console.log("[SeedFirestore] Seeding products...");
    
    await clearCollection("products");

    let count = 0;

    for (const product of SEED_PRODUCTS) {
      await setDoc(doc(db, "products", product.id), {
        ...product,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      count++;
      console.log(`[SeedFirestore] Added product: ${product.name}`);
    }

    const elapsed = Date.now() - startTime;
    console.log(`[SeedFirestore] Seeded ${count} products in ${elapsed}ms`);

    return {
      success: true,
      collection: "products",
      count,
    };
  } catch (error) {
    console.error("[SeedFirestore] Error seeding products:", error);
    return {
      success: false,
      collection: "products",
      count: 0,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================================================
// MAIN SEED FUNCTION
// ============================================================================

/**
 * Seed Firestore - Push all seed data to Firestore
 * 
 * This function:
 * 1. Clears existing stores and products collections
 * 2. Seeds the MVP store catalog with deterministic document IDs
 * 3. Seeds related products across all stores
 * 
 * Use this for development setup only. Runtime screens must rely on Firestore data as-is.
 */
export async function seedFirestore(): Promise<SeedStats> {
  const startTime = Date.now();
  
  console.log("=".repeat(60));
  console.log("[SeedFirestore] Starting seed operation...");
  console.log("=".repeat(60));
  
  const storesResult = await seedStores();
  const productsResult = await seedProducts();
  
  const totalTime = Date.now() - startTime;
  
  const stats: SeedStats = {
    stores: storesResult,
    products: productsResult,
    totalTime,
  };
  
  console.log("=".repeat(60));
  console.log("[SeedFirestore] Seed operation completed!");
  console.log(`[SeedFirestore] Stores: ${storesResult.success ? "✅" : "❌"} (${storesResult.count} documents)`);
  console.log(`[SeedFirestore] Products: ${productsResult.success ? "✅" : "❌"} (${productsResult.count} documents)`);
  console.log(`[SeedFirestore] Total time: ${totalTime}ms`);
  console.log("=".repeat(60));
  
  return stats;
}

/**
 * Seed Firestore and verify - Seeds and then reads back to verify
 */
export async function seedFirestoreWithVerification(): Promise<SeedStats> {
  console.log("[SeedFirestore] Seeding with verification...");
  
  // Perform the seed
  const stats = await seedFirestore();
  
  // Verify stores
  if (stats.stores.success) {
    const storesSnapshot = await getDocs(collection(db, "stores"));
    console.log(`[SeedFirestore] Verification: Found ${storesSnapshot.size} stores in Firestore`);
  }
  
  // Verify products
  if (stats.products.success) {
    const productsSnapshot = await getDocs(collection(db, "products"));
    console.log(`[SeedFirestore] Verification: Found ${productsSnapshot.size} products in Firestore`);
  }
  
  return stats;
}

/**
 * Reset Firestore - Clears all data from stores and products collections
 */
export async function resetFirestore(): Promise<{ stores: number; products: number }> {
  console.log("[SeedFirestore] Resetting Firestore...");
  
  const storesSnapshot = await getDocs(collection(db, "stores"));
  const storesCount = storesSnapshot.size;
  await clearCollection("stores");
  
  const productsSnapshot = await getDocs(collection(db, "products"));
  const productsCount = productsSnapshot.size;
  await clearCollection("products");
  
  console.log(`[SeedFirestore] Reset complete: ${storesCount} stores, ${productsCount} products removed`);
  
  return { stores: storesCount, products: productsCount };
}

// ============================================================================
// CLI EXECUTION
// ============================================================================

// Uncomment to run directly with ts-node
// if (require.main === module) {
//   seedFirestore()
//     .then((stats) => {
//       console.log("\n✅ Seed completed successfully!", stats);
//       process.exit(0);
//     })
//     .catch((error) => {
//       console.error("\n❌ Seed failed:", error);
//       process.exit(1);
//     });
// }

export default seedFirestore;
