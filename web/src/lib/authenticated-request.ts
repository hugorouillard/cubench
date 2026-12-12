import { ApiError, request } from "./api-client"
import { getFirebaseAuth } from "./firebase-client"

export const authenticatedRequest = async <T>(
    uid: string,
    path: string,
    options?: RequestInit,
): Promise<T> => {
    const auth = await getFirebaseAuth()
    const user = auth.currentUser
    if (!user || user.uid !== uid) throw new ApiError("Sign in again", 401)
    const token = await user.getIdToken()
    if (auth.currentUser !== user) throw new ApiError("Sign-in changed", 401)
    const headers = new Headers(options?.headers)
    headers.set("Authorization", `Bearer ${token}`)
    return request<T>(path, { ...options, headers, cache: "no-store" })
}
