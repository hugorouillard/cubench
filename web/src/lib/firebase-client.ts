import { initializeApp } from "firebase/app"
import {
    browserLocalPersistence,
    browserPopupRedirectResolver,
    browserSessionPersistence,
    initializeAuth,
} from "firebase/auth"
import { request } from "./api-client"

type FirebaseConfig = {
    projectId: string
    apiKey: string
    authDomain: string
}

const loadAuth = async () => {
    const config = await request<FirebaseConfig>("/api/auth/config", {
        signal: AbortSignal.timeout(5_000),
    })
    return initializeAuth(initializeApp(config), {
        // Match the explicit Remember me choices so another tab doesn't migrate the login.
        persistence: [browserLocalPersistence, browserSessionPersistence],
        popupRedirectResolver: browserPopupRedirectResolver,
    })
}

let initialization: ReturnType<typeof loadAuth> | undefined

export const getFirebaseAuth = () => {
    initialization ??= loadAuth().catch((error: unknown) => {
        initialization = undefined
        throw error
    })
    return initialization
}
