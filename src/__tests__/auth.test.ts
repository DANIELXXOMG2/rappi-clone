import { authService } from "../features/auth/model/auth.service";
import { GOOGLE_AUTH_ERROR } from "../features/auth/model/google-auth.types";
import { googleAuth as nativeGoogleAuth } from "../features/auth/model/google-auth.native";
import { googleAuth } from "../features/auth/model/google-auth";
import { secureStorage } from "../shared/lib/secureStorage";
import { getDoc, setDoc } from "firebase/firestore";

jest.mock("../features/auth/model/google-auth", () => ({
  googleAuth: {
    isAvailable: true,
    signIn: jest.fn(),
  },
}));

jest.mock("../shared/config/firebase", () => ({
  auth: { currentUser: null },
  db: {},
  firebaseGoogleConfig: {
    webClientId: null,
    iosClientId: null,
    androidClientId: null,
  },
}));

jest.mock("../shared/lib/secureStorage", () => ({
  secureStorage: {
    setItem: jest.fn(),
    deleteItem: jest.fn(),
    getItem: jest.fn(),
  },
}));

jest.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  updateProfile: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
}));

jest.mock("firebase/firestore", () => ({
  doc: jest.fn((...segments: string[]) => segments.join("/")),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  serverTimestamp: jest.fn(() => "serverTimestamp"),
}));

describe("google auth flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("exposes native availability as a boolean flag", () => {
    expect(typeof nativeGoogleAuth.isAvailable).toBe("boolean");
  });

  it("propagates controlled cancellation errors", async () => {
    (googleAuth.signIn as jest.Mock).mockRejectedValue({
      code: GOOGLE_AUTH_ERROR.CANCELLED,
      message: "Se canceló el inicio de sesión con Google.",
    });

    await expect(authService.signInWithGoogle()).rejects.toMatchObject({
      code: GOOGLE_AUTH_ERROR.CANCELLED,
    });
  });

  it("creates a Firestore profile on first Google sign-in", async () => {
    const mockUser = {
      uid: "user-123",
      email: "hola@example.com",
      displayName: "Hola Mundo",
      phoneNumber: null,
      photoURL: null,
      getIdToken: jest.fn().mockResolvedValue("token-123"),
    };

    (googleAuth.signIn as jest.Mock).mockResolvedValue({ user: mockUser });
    (getDoc as jest.Mock).mockResolvedValue({ exists: () => false });

    await authService.signInWithGoogle();

    expect(setDoc).toHaveBeenCalledWith(
      "[object Object]/users/user-123",
      expect.objectContaining({
        uid: "user-123",
        displayName: "Hola Mundo",
        email: "hola@example.com",
      })
    );
    expect(secureStorage.setItem).toHaveBeenCalledWith("auth_token", "token-123");
    expect(secureStorage.setItem).toHaveBeenCalledWith("auth_user_id", "user-123");
  });
});
