import { FirebaseError } from "firebase/app"
import {
    type Auth,
    browserLocalPersistence,
    browserSessionPersistence,
    createUserWithEmailAndPassword,
    EmailAuthProvider,
    GithubAuthProvider,
    GoogleAuthProvider,
    linkWithCredential,
    linkWithPopup,
    sendEmailVerification,
    sendPasswordResetEmail,
    setPersistence,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
    type User,
} from "firebase/auth"
import { getFirebaseAuth } from "../../lib/firebase-client"

export { sendEmailVerification }

export type SocialProvider = "google.com" | "github.com"

const socialProvider = (provider: SocialProvider) =>
    provider === "google.com"
        ? new GoogleAuthProvider()
        : new GithubAuthProvider()

const setRememberMe = (auth: Auth, remember: boolean) =>
    setPersistence(
        auth,
        remember ? browserLocalPersistence : browserSessionPersistence,
    )

export const login = async (
    email: string,
    password: string,
    remember: boolean,
) => {
    const auth = await getFirebaseAuth()
    await setRememberMe(auth, remember)
    await signInWithEmailAndPassword(auth, email, password)
}

export const loginWithProvider = async (
    provider: SocialProvider,
    remember: boolean,
) => {
    const auth = await getFirebaseAuth()
    await setRememberMe(auth, remember)
    await signInWithPopup(auth, socialProvider(provider))
}

export const register = async (email: string, password: string) => {
    const auth = await getFirebaseAuth()
    await setRememberMe(auth, true)
    const { user } = await createUserWithEmailAndPassword(auth, email, password)
    // Don't wait for email delivery before opening the account.
    void sendEmailVerification(user).catch(() => {})
    return user
}

export const resetPassword = async (email: string) => {
    const auth = await getFirebaseAuth()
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

export const linkProvider = async (user: User, provider: SocialProvider) => {
    await linkWithPopup(user, socialProvider(provider))
}

export const linkPassword = async (user: User, password: string) => {
    if (!user.emailVerified || !user.email)
        throw new Error("A verified email address is required")
    await linkWithCredential(
        user,
        EmailAuthProvider.credential(user.email, password),
    )
}

export const logout = async () => signOut(await getFirebaseAuth())
