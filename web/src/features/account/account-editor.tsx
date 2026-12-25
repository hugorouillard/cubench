import { faXmark } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useMutation } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"
import type { AccountDetails, AccountInput } from "../../types"
import { updateAccount } from "./api/update-account"

export const AccountEditor = ({
    uid,
    account,
    onClose,
    onSaved,
}: {
    uid: string
    account: AccountDetails
    onClose: () => void
    onSaved: (updated: AccountDetails) => void
}) => {
    const dialog = useRef<HTMLDialogElement>(null)
    const close = () => dialog.current?.close()
    const [name, setName] = useState(account.display_name)
    const [bio, setBio] = useState(account.bio)
    const save = useMutation({
        mutationFn: (input: AccountInput) => updateAccount(uid, input),
        onSuccess: (updated) => {
            onSaved(updated)
            close()
        },
    })
    useEffect(() => {
        dialog.current?.showModal()
        dialog.current?.querySelector("input")?.focus()
    }, [])

    return (
        <dialog
            className="w-9/10 max-w-lg rounded-xl bg-page text-ink ring-4 ring-surface backdrop:bg-black/60"
            ref={dialog}
            aria-labelledby="account-editor-title"
            onClose={onClose}
            onCancel={(event) => {
                if (save.isPending) event.preventDefault()
            }}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !save.isPending)
                    close()
            }}
        >
            <form
                className="grid gap-4 p-5 text-sm sm:p-8"
                onSubmit={(event) => {
                    event.preventDefault()
                    save.mutate({ display_name: name.trim(), bio: bio.trim() })
                }}
            >
                <header className="flex items-center justify-between">
                    <h2 className="text-xl" id="account-editor-title">
                        edit account
                    </h2>
                    <button
                        type="button"
                        className="size-9 text-muted enabled:hover:text-ink"
                        onClick={close}
                        disabled={save.isPending}
                        aria-label="Close account editor"
                    >
                        <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                    </button>
                </header>
                <label className="grid gap-2 text-muted">
                    display name
                    <input
                        className="w-full rounded-lg bg-surface p-3 text-base text-ink"
                        required
                        maxLength={40}
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                    />
                </label>
                <label className="grid gap-2 text-muted">
                    bio
                    <textarea
                        className="w-full rounded-lg bg-surface p-3 text-base text-ink"
                        maxLength={160}
                        rows={4}
                        value={bio}
                        onChange={(event) => setBio(event.target.value)}
                    />
                    <small className="justify-self-end text-xs">
                        {bio.length}/160
                    </small>
                </label>
                {save.error && (
                    <p className="text-error" role="alert">
                        {save.error.message}
                    </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                    <button
                        className="rounded-lg bg-surface px-4 py-3 enabled:hover:text-accent"
                        type="button"
                        onClick={close}
                        disabled={save.isPending}
                    >
                        cancel
                    </button>
                    <button
                        className="rounded-lg bg-accent px-4 py-3 text-page enabled:hover:bg-ink"
                        type="submit"
                        disabled={save.isPending || !name.trim()}
                    >
                        {save.isPending ? "saving..." : "save account"}
                    </button>
                </div>
            </form>
        </dialog>
    )
}
