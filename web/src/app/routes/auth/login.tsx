import { useNavigate } from "react-router"
import { AuthPage } from "../../../features/auth/auth-page"

export const LoginRoute = () => {
    const navigate = useNavigate()

    return (
        <AuthPage onSuccess={() => navigate("/account", { replace: true })} />
    )
}
