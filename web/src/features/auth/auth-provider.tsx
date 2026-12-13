import { useQuery, useQueryClient } from "@tanstack/react-query"
import type { User } from "firebase/auth"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { getFirebaseAuth } from "../../lib/firebase-client"
import * as profileApi from "./api/profile"
import * as firebaseAuth from "./firebase-auth"
import { AuthContext, type AuthOperation, type AuthSession } from "./use-auth"

const profileKey = (uid: string | undefined) =>
    ["auth", "profile", uid] as const
const loadProfile = async (
    user: User,
    signal: AbortSignal,
): Promise<AuthSession> => {
    const account = await profileApi.getProfile(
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
    const firebase = useQuery({
        queryKey: ["auth", "firebase"],
        queryFn: getFirebaseAuth,
        staleTime: Infinity,
    })
    const auth = firebase.data
    useEffect(() => {
        if (!auth) return
        return auth.onAuthStateChanged((next) => {
            const previous = previousUid.current
            if (previous !== undefined && previous !== next?.uid) {
                client.removeQueries({
                    queryKey: profileKey(previous),
                    exact: true,
                })
                client.removeQueries({ queryKey: ["account", previous] })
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
                login: (email, password, remember) =>
                    run("login", () =>
                        firebaseAuth.login(email, password, remember),
                    ),
                loginWithProvider: (provider, remember) =>
                    run("login", () =>
                        firebaseAuth.loginWithProvider(provider, remember),
                    ),
                register: (email, password) =>
                    run("register", () =>
                        firebaseAuth.register(email, password),
                    ),
                createProfile: (username) =>
                    run("profile", async () => {
                        const target = currentUser()
                        const account = await profileApi.createProfile(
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
                resendVerification: () =>
                    run("resend", () =>
                        firebaseAuth.sendEmailVerification(currentUser()),
                    ),
                resetPassword: (email) =>
                    run("reset", () => firebaseAuth.resetPassword(email)),
                linkProvider: (provider) =>
                    run("link", () =>
                        firebaseAuth.linkProvider(currentUser(), provider),
                    ),
                linkPassword: (password) =>
                    run("link", () =>
                        firebaseAuth.linkPassword(currentUser(), password),
                    ),
                retry: () => {
                    void (firebase.isError
                        ? firebase.refetch()
                        : profile.refetch())
                },
                logout: () => run("logout", firebaseAuth.logout),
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
