import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { faArrowRightFromBracket } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faChartLine, faGlobeAmericas, faUser } from "free-solid-svg-icons-v5"
import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"
import { ErrorNotification } from "../../components/ui/error-notification"
import type { Account } from "../../types"
import { useAuth } from "./use-auth"

type AccountMenuProps = {
    account: Account
}

export const AccountMenu = ({ account }: AccountMenuProps) => {
    const navigate = useNavigate()
    const { logout, pending } = useAuth()
    const [error, setError] = useState("")
    const [open, setOpen] = useState(false)
    const menuRef = useRef<HTMLElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const dismissedRef = useRef(false)
    const dismissMenu = useCallback(() => {
        dismissedRef.current = true
        setOpen(false)
    }, [])

    useEffect(() => {
        if (!open) return

        function handlePointerDown(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !menuRef.current?.contains(event.target)
            ) {
                dismissMenu()
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                dismissMenu()
                buttonRef.current?.focus()
            }
        }

        document.addEventListener("pointerdown", handlePointerDown)
        document.addEventListener("keydown", handleKeyDown)
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown)
            document.removeEventListener("keydown", handleKeyDown)
        }
    }, [open, dismissMenu])

    function openAccount() {
        dismissMenu()
        navigate("/account")
    }

    async function signOut() {
        dismissMenu()
        try {
            await logout()
        } catch (error) {
            setError(
                error instanceof Error ? error.message : "Could not sign out.",
            )
        }
    }

    return (
        <nav
            className="relative ml-auto"
            aria-label="Account"
            ref={menuRef}
            onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && !dismissedRef.current) {
                    setOpen(true)
                }
            }}
            onPointerLeave={(event) => {
                if (event.pointerType !== "mouse") return
                dismissedRef.current = false
                if (
                    !(
                        document.activeElement instanceof HTMLElement &&
                        event.currentTarget.contains(document.activeElement) &&
                        document.activeElement.matches(":focus-visible")
                    )
                ) {
                    setOpen(false)
                }
            }}
            onFocusCapture={() => {
                if (!dismissedRef.current) setOpen(true)
            }}
            onBlur={(event) => {
                if (
                    !(
                        event.relatedTarget instanceof Node &&
                        event.currentTarget.contains(event.relatedTarget)
                    )
                ) {
                    dismissedRef.current = false
                    setOpen(false)
                }
            }}
        >
            <button
                className="flex h-10 min-w-10 items-center justify-center gap-2 px-2 text-account hover:text-ink aria-expanded:text-ink"
                ref={buttonRef}
                type="button"
                onPointerDown={(event) => {
                    if (event.pointerType === "touch")
                        dismissedRef.current = true
                }}
                onClick={() => {
                    if (window.matchMedia?.("(pointer: coarse)").matches) {
                        dismissedRef.current = open
                        setOpen(!open)
                    } else {
                        openAccount()
                    }
                }}
                aria-label={`Account menu for ${account.display_name}`}
                aria-expanded={open}
                aria-controls={open ? "account-menu" : undefined}
                title="Account"
            >
                <FontAwesomeIcon
                    icon={faUser as IconDefinition}
                    fixedWidth
                    aria-hidden="true"
                />
                <span className="hidden max-w-40 truncate text-xs md:block">
                    {account.display_name}
                </span>
            </button>
            {error && (
                <ErrorNotification
                    message={error}
                    onDismiss={() => setError("")}
                />
            )}
            {open && (
                <div
                    className="absolute top-full right-0 w-max pt-2"
                    id="account-menu"
                    role="group"
                    aria-label="Account actions"
                >
                    <div className="grid rounded-lg bg-surface text-xs ring-4 ring-page *:flex *:items-center *:gap-2 *:rounded-lg *:px-4 *:py-3">
                        <Link
                            className="hover:bg-ink hover:text-page"
                            to="/account"
                            onClick={dismissMenu}
                        >
                            <FontAwesomeIcon
                                icon={faChartLine as IconDefinition}
                                fixedWidth
                                aria-hidden="true"
                            />
                            User stats
                        </Link>
                        <button
                            type="button"
                            className="text-muted"
                            aria-disabled="true"
                            title="Public profile (coming soon)"
                        >
                            <FontAwesomeIcon
                                icon={faGlobeAmericas as IconDefinition}
                                fixedWidth
                                aria-hidden="true"
                            />
                            Public profile
                        </button>
                        <button
                            type="button"
                            className="enabled:hover:bg-ink enabled:hover:text-page"
                            disabled={pending === "logout"}
                            onClick={() => void signOut()}
                        >
                            <FontAwesomeIcon
                                icon={faArrowRightFromBracket}
                                fixedWidth
                                aria-hidden="true"
                            />
                            Sign out
                        </button>
                    </div>
                </div>
            )}
        </nav>
    )
}
