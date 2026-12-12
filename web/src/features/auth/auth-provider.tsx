import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
    createUserWithEmailAndPassword,
    EmailAuthProvider,
    linkWithCredential,
    linkWithPopup,
    onAuthStateChanged,
    sendEmailVerification,
    signOut,
    type User,
} from "firebase/auth"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { getFirebaseAuth } from "../../lib/firebase-client"
import * as api from "./api/auth"
import { AuthContext, type AuthOperation, type AuthSession } from "./use-auth"

const profileKey = (uid: string | undefined) =>
    ["auth", "profile", uid] as const
const loadProfile = async (
    user: User,
    signal: AbortSignal,
): Promise<AuthSession> => {
    const token = await user.getIdTokenResult()
    if (
        token.signInProvider === "password" &&
        token.claims.email_verified !== true
    ) {
        return { phase: "verify", email: user.email ?? "" }
    }
    const account = await api.getProfile(
        user.uid,
        AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
    )
    return account
        ? { phase: "ready", uid: user.uid, account }
        : { phase: "onboarding" }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const client = useQueryClient()
    const [user, setUser] = useState<User | null>()
    const previousUid = useRef<string | undefined>(undefined)
    const [pending, setPending] = useState<AuthOperation | null>(null)
    const [signup, setSignup] = useState<{
        uid: string
        username: string
        verificationSent: boolean
    } | null>(null)
    const firebase = useQuery({
        queryKey: ["auth", "firebase"],
        queryFn: getFirebaseAuth,
        staleTime: Infinity,
    })
    const auth = firebase.data
    useEffect(() => {
        if (!auth) return
        return onAuthStateChanged(auth, (next) => {
            const previous = previousUid.current
            if (previous !== undefined && previous !== next?.uid) {
                client.removeQueries({
                    queryKey: profileKey(previous),
                    exact: true,
                })
                client.removeQueries({ queryKey: ["account", previous] })
                setSignup(null)
            }
            previousUid.current = next?.uid
            setUser(next)
        })
    }, [auth, client])

    const profile = useQuery({
        queryKey: profileKey(user?.uid),
        enabled: Boolean(user),
        queryFn: ({ signal }) => (user ? loadProfile(user, signal) : null),
        staleTime: Infinity,
    })
    const error = firebase.error ?? profile.error
    const session: AuthSession = error
        ? {
              phase: "error",
              message: "Could not check your account. Try again.",
          }
        : user === undefined
          ? { phase: "checking" }
          : !user
            ? { phase: "guest" }
            : (profile.data ?? { phase: "checking" })

    const run = async <T,>(
        operation: AuthOperation,
        work: () => Promise<T>,
    ) => {
        setPending(operation)
        try {
            return await work()
        } finally {
            setPending(null)
        }
    }
    const currentUser = () => {
        if (!user || auth?.currentUser !== user)
            throw new Error("Sign in again")
        return user
    }

    return (
        <AuthContext.Provider
            value={{
                session,
                signedIn: Boolean(user),
                pending,
                email: user?.email ?? null,
                emailVerified: user?.emailVerified ?? false,
                methods:
                    user?.providerData.map((method) => method.providerId) ?? [],
                signup: signup && signup.uid === user?.uid ? signup : null,
                login: (email, password, remember) =>
                    run("login", async () =>
                        api.login(
                            await getFirebaseAuth(),
                            email,
                            password,
                            remember,
                        ),
                    ),
                loginWithProvider: (provider, remember) =>
                    run("login", async () =>
                        api.loginWithProvider(
                            await getFirebaseAuth(),
                            provider,
                            remember,
                        ),
                    ),
                register: (username, email, password) =>
                    run("register", async () => {
                        const firebaseAuth = await getFirebaseAuth()
                        await api.setRememberMe(firebaseAuth, true)
                        const result = await createUserWithEmailAndPassword(
                            firebaseAuth,
                            email,
                            password,
                        )
                        let verificationSent = false
                        try {
                            await sendEmailVerification(result.user)
                            verificationSent = true
                        } finally {
                            setSignup({
                                uid: result.user.uid,
                                username,
                                verificationSent,
                            })
                        }
                    }),
                createProfile: (username) =>
                    run("profile", async () => {
                        const target = currentUser()
                        const account = await api.createProfile(
                            target.uid,
                            username,
                        )
                        if (auth?.currentUser === target) {
                            client.setQueryData<AuthSession>(
                                profileKey(target.uid),
                                () => ({
                                    phase: "ready",
                                    uid: target.uid,
                                    account,
                                }),
                            )
                        }
                    }),
                checkVerification: () =>
                    run("verify", async () => {
                        const target = currentUser()
                        await target.reload()
                        await target.getIdToken(true)
                        if (
                            !target.emailVerified ||
                            auth?.currentUser !== target
                        )
                            return false
                        await profile.refetch({ throwOnError: true })
                        return true
                    }),
                resendVerification: () =>
                    run("resend", () => sendEmailVerification(currentUser())),
                resetPassword: (email) =>
                    run("reset", async () =>
                        api.resetPassword(await getFirebaseAuth(), email),
                    ),
                linkProvider: (provider) =>
                    run("link", async () => {
                        await linkWithPopup(
                            currentUser(),
                            api.socialProvider(provider),
                        )
                    }),
                linkPassword: (password) =>
                    run("link", async () => {
                        const target = currentUser()
                        if (!target.emailVerified || !target.email)
                            throw new Error(
                                "A verified email address is required",
                            )
                        await linkWithCredential(
                            target,
                            EmailAuthProvider.credential(
                                target.email,
                                password,
                            ),
                        )
                    }),
                retry: () => {
                    void (firebase.isError
                        ? firebase.refetch()
                        : profile.refetch())
                },
                logout: () =>
                    run("logout", async () => signOut(await getFirebaseAuth())),
                applyAccount: (updated) => {
                    if (!user || auth?.currentUser !== user) return
                    client.setQueryData<AuthSession>(
                        profileKey(user.uid),
                        (current) =>
                            current?.phase === "ready" &&
                            current.account.id === updated.id
                                ? {
                                      ...current,
                                      account: {
                                          ...current.account,
                                          ...updated,
                                      },
                                  }
                                : current,
                    )
                },
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}
