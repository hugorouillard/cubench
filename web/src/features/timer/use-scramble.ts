import { randomScrambleForEvent } from "cubing/scramble"
import { useEffect, useState } from "react"

export const useScramble = () => {
    const [scramble, setScramble] = useState("")
    const [error, setError] = useState("")
    useEffect(() => {
        if (scramble || error) return
        let cancelled = false
        randomScrambleForEvent("333")
            .then((result) => {
                if (!cancelled) setScramble(result.toString())
            })
            .catch(() => {
                if (!cancelled)
                    setError("Could not generate scramble. Click to try again.")
            })
        return () => {
            cancelled = true
        }
    }, [scramble, error])
    const next = () => {
        setScramble("")
        setError("")
    }
    return { scramble, error, next }
}
