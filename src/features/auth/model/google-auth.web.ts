import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "../../../shared/config/firebase";
import type { GoogleAuthAdapter } from "./google-auth.types";

export const googleAuth: GoogleAuthAdapter = {
  isAvailable: true,
  signIn: () => {
    const provider = new GoogleAuthProvider();
    return signInWithPopup(auth, provider);
  },
};
