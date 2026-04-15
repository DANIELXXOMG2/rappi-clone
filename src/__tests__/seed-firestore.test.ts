import { seedFirestore } from "../shared/config/seed-firestore";
import { SEED_PRODUCTS, SEED_STORES } from "../shared/config/seed-data";
import { getDocs, setDoc } from "firebase/firestore";

jest.mock("../shared/config/firebase", () => ({
  db: {},
}));

jest.mock("firebase/firestore", () => ({
  collection: jest.fn((...segments: string[]) => segments.join("/")),
  deleteDoc: jest.fn(),
  doc: jest.fn((...segments: string[]) => segments.join("/")),
  getDocs: jest.fn(),
  setDoc: jest.fn(),
}));

describe("seedFirestore", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getDocs as jest.Mock).mockResolvedValue({ docs: [], size: 0 });
    (setDoc as jest.Mock).mockResolvedValue(undefined);
  });

  it("writes stores and products using deterministic document IDs", async () => {
    const result = await seedFirestore();

    expect(result.stores.count).toBe(SEED_STORES.length);
    expect(result.products.count).toBe(SEED_PRODUCTS.length);
    expect(setDoc).toHaveBeenCalledWith(
      expect.stringContaining("/stores/store-ramen-nakamura"),
      expect.objectContaining({
        name: "Ramen Nakamura",
      })
    );
    expect(setDoc).toHaveBeenCalledWith(
      expect.stringContaining("/products/prod-ramen-nakamura-1"),
      expect.objectContaining({
        storeId: "store-ramen-nakamura",
      })
    );
  });
});
