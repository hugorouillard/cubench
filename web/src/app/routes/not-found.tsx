import { Link } from "react-router"

export const NotFoundRoute = () => {
    return (
        <>
            <h1>404 - Not Found</h1>
            <Link to="/">Go Home</Link>
        </>
    )
}
