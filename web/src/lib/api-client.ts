export class ApiError extends Error {
    readonly status: number
    constructor(message: string, status: number) {
        super(message)
        this.status = status
    }
}

export const request = async <T>(
    path: string,
    options?: RequestInit,
): Promise<T> => {
    const headers = new Headers(options?.headers)
    if (options?.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json")
    }
    const response = await fetch(path, { ...options, headers })
    if (!response.ok) {
        const body = await response.json().catch(() => null)
        const detail = body?.detail
        const message =
            typeof detail === "string"
                ? detail
                : Array.isArray(detail)
                  ? detail.map((issue) => issue.msg).join("; ")
                  : null
        throw new ApiError(
            message || `Request failed (${response.status})`,
            response.status,
        )
    }
    if (response.status === 204) return undefined as T
    return response.json()
}
