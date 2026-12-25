import { Link } from "react-router"

export const NotFoundRoute = () => {
    return (
        <main className="grid min-h-svh place-content-center justify-items-center gap-4">
            <h1 className="text-2xl">404 - Not Found</h1>
            <Link className="text-accent hover:underline" to="/">
                Go Home
            </Link>
        </main>
    )
}
