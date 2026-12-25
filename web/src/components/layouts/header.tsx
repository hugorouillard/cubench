import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { faStopwatch } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faCog, faFlagCheckered, faInfo } from "free-solid-svg-icons-v5"
import type { ReactNode } from "react"
import { Link, NavLink } from "react-router"

export const Header = ({ children }: { children: ReactNode }) => (
    <header className="z-10 flex items-center gap-3 sm:gap-5">
        <Link
            className="flex items-center gap-2"
            to="/"
            aria-label="Cubench home"
        >
            <svg
                className="size-9 text-accent"
                viewBox="0 0 48 48"
                aria-hidden="true"
            >
                <use href="/favicon.svg#cubench-mark" />
            </svg>
            <span className="hidden font-brand text-3xl tracking-tighter group-has-data-focused:block sm:block">
                cubench
            </span>
        </Link>
        <nav
            className="flex flex-1 items-center group-has-data-focused:hidden"
            aria-label="Main views"
        >
            <NavLink
                to="/"
                aria-label="Timer"
                className="grid size-10 place-items-center text-error hover:text-ink"
            >
                <FontAwesomeIcon icon={faStopwatch} />
            </NavLink>
            {(
                [
                    ["Versus", faFlagCheckered, "text-versus"],
                    ["About", faInfo, "text-about"],
                    ["Options", faCog, "text-ready"],
                ] as const
            ).map(([label, icon, color]) => (
                <button
                    key={label}
                    className={`size-10 ${color}`}
                    type="button"
                    aria-label={label}
                    aria-disabled="true"
                    title={`${label} (coming soon)`}
                >
                    <FontAwesomeIcon icon={icon as IconDefinition} />
                </button>
            ))}
            {children}
        </nav>
    </header>
)
