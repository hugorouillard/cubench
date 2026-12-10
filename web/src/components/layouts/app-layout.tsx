import type { ReactNode } from "react"
import { Footer } from "./footer"
import { Header } from "./header/header"
import "./app.css"

export const AppLayout = ({
    children,
    accountNav,
}: {
    children: ReactNode
    accountNav: ReactNode
}) => {
    return (
        <div className="app">
            <Header>{accountNav}</Header>
            {children}
            <Footer />
        </div>
    )
}
