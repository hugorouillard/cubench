import { createContext, useContext } from "react"
import type { Account, AccountDetails } from "../../types"
import type { SocialProvider } from "./firebase-auth"

export type AuthOperation =
    | "login"
    | "register"
    | "logout"
    | "profile"
    | "resend"
    | "reset"
    | "link"
export type AuthSession =
    | { phase: "checking" | "guest" }
    | { phase: "onboarding"; error?: string }
    | { phase: "error"; message: string }
    | { phase: "ready"; uid: string; account: Account }

export type AuthContextValue = {
    session: AuthSession
    signedIn: boolean
    pending: AuthOperation | null
    email: string | null
    emailVerified: boolean
    methods: string[]
    login: (email: string, password: string, remember: boolean) => Promise<void>
    loginWithProvider: (
        provider: SocialProvider,
        remember: boolean,
    ) => Promise<void>
    register: (
        email: string,
        password: string,
        username: string,
    ) => Promise<void>
    createProfile: (username: string) => Promise<void>
    resendVerification: () => Promise<void>
    resetPassword: (email: string) => Promise<void>
    linkProvider: (provider: SocialProvider) => Promise<void>
    linkPassword: (password: string) => Promise<void>
    retry: () => void
    logout: () => Promise<void>
    applyAccount: (account: AccountDetails) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
    const auth = useContext(AuthContext)
    if (!auth) throw new Error("useAuth must be used within AuthProvider")
    return auth
}
