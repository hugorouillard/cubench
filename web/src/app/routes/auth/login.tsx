import { Navigate } from "react-router"
import { AuthPage } from "../../../features/auth/auth-page"
import { useAuth } from "../../../features/auth/use-auth"

export const LoginRoute = () => {
    const { session } = useAuth()
    return session.phase === "ready" ? (
        <Navigate to="/account" replace />
    ) : (
        <AuthPage />
    )
}
