import { useMemo } from "react"
import { createBrowserRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { NotFoundRoute } from "./routes/not-found"
import AppRoot from "./routes/root"

const createAppRouter = () =>
    createBrowserRouter([
        {
            path: "/",
            element: <AppRoot />,
            children: [
                {
                    index: true,
                    lazy: () =>
                        import("./routes/app/practice").then((module) => ({
                            Component: module.PracticeRoute,
                        })),
                },
                {
                    path: "login",
                    lazy: () =>
                        import("./routes/auth/login").then((module) => ({
                            Component: module.LoginRoute,
                        })),
                },
                {
                    path: "account",
                    lazy: () =>
                        import("./routes/app/account").then((module) => ({
                            Component: module.AccountRoute,
                        })),
                },
            ],
        },
        {
            path: "*",
            element: <NotFoundRoute />,
        },
    ])

export const AppRouter = () => {
    const router = useMemo(createAppRouter, [])
    return <RouterProvider router={router} />
}
