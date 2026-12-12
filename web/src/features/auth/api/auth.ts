import { FirebaseError } from "firebase/app"
import {
    type Auth,
    browserLocalPersistence,
    browserSessionPersistence,
    GithubAuthProvider,
    GoogleAuthProvider,
    sendPasswordResetEmail,
    setPersistence,
    signInWithEmailAndPassword,
    signInWithPopup,
} from "firebase/auth"
import { authenticatedRequest } from "../../../lib/authenticated-request"
import type { Account } from "../../../types"

export type SocialProvider = "google.com" | "github.com"

export const socialProvider = (provider: SocialProvider) =>
    provider === "google.com"
        ? new GoogleAuthProvider()
        : new GithubAuthProvider()

export const setRememberMe = (auth: Auth, remember: boolean) =>
    setPersistence(
        auth,
        remember ? browserLocalPersistence : browserSessionPersistence,
    )

export const login = async (
    auth: Auth,
    email: string,
    password: string,
    remember: boolean,
) => {
    await setRememberMe(auth, remember)
    await signInWithEmailAndPassword(auth, email, password)
}

export const loginWithProvider = async (
    auth: Auth,
    provider: SocialProvider,
    remember: boolean,
) => {
    await setRememberMe(auth, remember)
    await signInWithPopup(auth, socialProvider(provider))
}

export const resetPassword = async (auth: Auth, email: string) => {
    try {
        await sendPasswordResetEmail(auth, email)
    } catch (error) {
        // Keep the same response regardless of whether the address is registered.
        if (
            !(
                error instanceof FirebaseError &&
                error.code === "auth/user-not-found"
            )
        )
            throw error
    }
}

export const getProfile = (uid: string, signal: AbortSignal) =>
    authenticatedRequest<Account | null>(uid, "/api/auth/profile", { signal })

export const createProfile = (uid: string, username: string) =>
    authenticatedRequest<Account>(uid, "/api/auth/profile", {
        method: "POST",
        body: JSON.stringify({ username }),
        signal: AbortSignal.timeout(10_000),
    })
