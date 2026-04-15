import type { UserCredential } from "firebase/auth";

export const GOOGLE_AUTH_ERROR = {
  UNSUPPORTED: "auth/operation-not-supported-in-this-environment",
  CANCELLED: "auth/cancelled-popup-request",
  MISSING_CLIENT_ID: "auth/missing-google-client-id",
  INVALID_ID_TOKEN: "auth/invalid-google-id-token",
} as const;

export type GoogleAuthErrorCode = (typeof GOOGLE_AUTH_ERROR)[keyof typeof GOOGLE_AUTH_ERROR];

export interface GoogleAuthAdapter {
  isAvailable: boolean;
  signIn: () => Promise<UserCredential>;
}
