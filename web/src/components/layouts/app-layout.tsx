import { type ReactNode, useEffect, useState } from "react"
import { Footer } from "./footer"
import { Header } from "./header/header"
import "./app.css"
import { useNavigation } from "react-router"
import { Loading } from "../ui/loading"

export function AppLayout({ children }: { children: ReactNode }) {
    const navigation = useNavigation()
    const isLoading = navigation.state === "loading"
    const [delayElapsed, setDelayElapsed] = useState(false)

    // only show loading screen after 500ms to prevent constant flashing
    useEffect(() => {
        if (!isLoading) {
            setDelayElapsed(false)
            return
        }

        const timeout = window.setTimeout(() => setDelayElapsed(true), 500)
        return () => window.clearTimeout(timeout)
    }, [isLoading])

    const showLoading = isLoading && delayElapsed

    return (
        <div className="app">
            <Header />
            {showLoading ? <Loading /> : children}
            <Footer />
        </div>
    )
}
