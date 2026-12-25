import type { ComponentProps } from "react"
import { useAuth } from "./use-auth"

export const AuthField = ({
    label,
    ...input
}: ComponentProps<"input"> & { label: string }) => {
    const { pending } = useAuth()
    return (
        <input
            className="w-full rounded-lg bg-surface px-4 py-3 text-base text-ink placeholder:text-muted"
            required
            aria-label={label}
            placeholder={label}
            disabled={pending !== null}
            {...input}
        />
    )
}
