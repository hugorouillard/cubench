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
    const [name, setName] = useState(account.display_name)
    const [bio, setBio] = useState(account.bio)
    const save = useMutation({
        mutationFn: (input: AccountInput) => updateAccount(uid, input),
        onSuccess: (updated) => {
            onSaved(updated)
            onClose()
        },
    })
    useEffect(() => {
        dialog.current?.showModal()
    }, [])

    return (
        <dialog
            className="account-editor-dialog"
            ref={dialog}
            aria-labelledby="account-editor-title"
            onClose={onClose}
            onCancel={(event) => {
                if (save.isPending) event.preventDefault()
            }}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !save.isPending)
                    onClose()
            }}
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault()
                    save.mutate({ display_name: name.trim(), bio: bio.trim() })
                }}
            >
                <header>
                    <h2 id="account-editor-title">edit account</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={save.isPending}
                        aria-label="Close account editor"
                    >
                        <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                    </button>
                </header>
                <label>
                    display name
                    <input
                        autoFocus
                        required
                        maxLength={40}
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                    />
                </label>
                <label>
                    bio
                    <textarea
                        maxLength={160}
                        rows={4}
                        value={bio}
                        onChange={(event) => setBio(event.target.value)}
                    />
                    <small>{bio.length}/160</small>
                </label>
                {save.error && <p role="alert">{save.error.message}</p>}
                <div className="account-editor-actions">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={save.isPending}
                    >
                        cancel
                    </button>
                    <button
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
