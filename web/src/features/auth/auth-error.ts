import { FirebaseError } from "firebase/app"

export const authError = (error: unknown) => {
    if (!(error instanceof FirebaseError)) {
        return error instanceof Error ? error.message : "Something went wrong"
    }
    switch (error.code) {
        case "auth/invalid-email":
            return "Enter a valid email address."
        case "auth/invalid-credential":
        case "auth/user-not-found":
        case "auth/wrong-password":
            return "Email or password is incorrect."
        case "auth/email-already-in-use":
        case "auth/account-exists-with-different-credential":
            return "An account already uses this email. Sign in with your existing method, then link another in your account."
        case "auth/credential-already-in-use":
            return "That sign-in method is already linked to a different account."
        case "auth/provider-already-linked":
            return "That sign-in method is already linked."
        case "auth/requires-recent-login":
            return "Sign out and back in before changing your sign-in methods."
        case "auth/weak-password":
        case "auth/password-does-not-meet-requirements":
            return "Choose a stronger password."
        case "auth/popup-closed-by-user":
        case "auth/cancelled-popup-request":
            return "The sign-in window was closed."
        case "auth/popup-blocked":
            return "Allow popups for Cubench and try again."
        case "auth/too-many-requests":
            return "Too many attempts. Try again later."
        case "auth/network-request-failed":
            return "Could not reach sign-in. Check your connection and try again."
        default:
            return "Could not complete the request. Try again."
    }
}
