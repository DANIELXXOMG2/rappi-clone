import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { GoogleAuthProvider, signInWithCredential, type UserCredential } from "firebase/auth";
import { auth, firebaseGoogleConfig } from "../../../shared/config/firebase";
import { GOOGLE_AUTH_ERROR, type GoogleAuthAdapter, type GoogleAuthErrorCode } from "./google-auth.types";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_DISCOVERY = {
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: "https://oauth2.googleapis.com/token",
  revocationEndpoint: "https://oauth2.googleapis.com/revoke",
} as const;

function createGoogleAuthError(code: GoogleAuthErrorCode, message: string): Error & { code: GoogleAuthErrorCode } {
  const error = new Error(message) as Error & { code: GoogleAuthErrorCode };
  error.code = code;
  return error;
}

function getNativeGoogleClientId(): string | null {
  if (Platform.OS === "ios") {
    return firebaseGoogleConfig.iosClientId ?? firebaseGoogleConfig.androidClientId;
  }

  return firebaseGoogleConfig.androidClientId ?? firebaseGoogleConfig.iosClientId;
}

function createNonce(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function signInWithGoogleOnNative(): Promise<UserCredential> {
  const clientId = getNativeGoogleClientId();

  if (!clientId) {
    throw createGoogleAuthError(
      GOOGLE_AUTH_ERROR.MISSING_CLIENT_ID,
      "Falta configurar el client ID nativo de Google en Expo."
    );
  }

  const nonce = createNonce();
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: "rappi-clone",
    path: "auth/google",
  });

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ["openid", "profile", "email"],
    redirectUri,
    responseType: AuthSession.ResponseType.IdToken,
    extraParams: {
      nonce,
    },
  });

  const result = await request.promptAsync(GOOGLE_DISCOVERY);

  if (result.type !== "success") {
    throw createGoogleAuthError(
      GOOGLE_AUTH_ERROR.CANCELLED,
      "Se canceló el inicio de sesión con Google."
    );
  }

  const idToken = result.params.id_token;

  if (!idToken) {
    throw createGoogleAuthError(
      GOOGLE_AUTH_ERROR.INVALID_ID_TOKEN,
      "Google no devolvió un token válido."
    );
  }

  const credential = GoogleAuthProvider.credential(idToken);
  return signInWithCredential(auth, credential);
}

export const googleAuth: GoogleAuthAdapter = {
  isAvailable: getNativeGoogleClientId() !== null,
  signIn: signInWithGoogleOnNative,
};
