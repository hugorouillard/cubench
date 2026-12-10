import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { faStopwatch } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faCog, faFlagCheckered, faInfo } from "free-solid-svg-icons-v5"
import { Link, NavLink } from "react-router"
import "./header.css"
import type { ReactNode } from "react"

export const Header = ({ children }: { children: ReactNode }) => {
    return (
        <header className="site-header page-width">
            <Link className="brand" to="/" aria-label="Cubench home">
                <span className="brand-mark" aria-hidden="true">
                    <svg
                        viewBox="0 0 48 48"
                        aria-hidden="true"
                        focusable="false"
                    >
                        <use href="/favicon.svg#cubench-mark" />
                    </svg>
                </span>
                <strong className="brand-copy">cubench</strong>
            </Link>
            <nav className="main-nav focus-chrome" aria-label="Main views">
                <NavLink
                    to="/"
                    aria-label="Timer"
                    className={({ isActive }) => (isActive ? "active" : "")}
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faStopwatch}
                        fixedWidth
                        aria-hidden="true"
                    />
                </NavLink>
                <button
                    type="button"
                    aria-label="Versus"
                    aria-disabled="true"
                    title="Versus (coming soon)"
                    data-nav-item="versus"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faFlagCheckered as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                </button>
                <button
                    type="button"
                    aria-label="About"
                    aria-disabled="true"
                    title="About (coming soon)"
                    data-nav-item="about"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faInfo as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                </button>
                <button
                    type="button"
                    aria-label="Options"
                    aria-disabled="true"
                    title="Options (coming soon)"
                    data-nav-item="options"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faCog as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                </button>
                {children}
            </nav>
        </header>
    )
}
