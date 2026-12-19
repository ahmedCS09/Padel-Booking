import { useState, useEffect } from "react"
import { sendTournamentInvites } from "../services/tournamentService"
import { useSelector } from "react-redux"
import { useQueryClient } from "@tanstack/react-query"
import toast from "react-hot-toast"
import { AlertTriangleIcon, MailIcon, PlusIcon, TrashIcon, TrophyIcon, UsersIcon, XIcon } from "./Icons"

export default function InvitesModal({
    isOpen,
    onClose,
    selectedTournament
}) {
    const user = useSelector((state) => state.auth.user)
    const queryClient = useQueryClient()

    const [emails, setEmails] = useState([""])
    const [isSending, setIsSending] = useState(false)
    const [formError, setFormError] = useState("")

    // Reset fields whenever modal opens or tournament changes
    useEffect(() => {
        if (isOpen) {
            setEmails([""])
            setFormError("")
            setIsSending(false)
        }
    }, [isOpen, selectedTournament])

    if (!isOpen) return null

    const maxTeammates = 3 // Allows up to 3 teammates (You + 3 = 4 players max)

    const handleAddTeammate = () => {
        if (emails.length < maxTeammates) {
            setEmails(prev => [...prev, ""])
            setFormError("")
        }
    }

    const handleEmailChange = (index, value) => {
        setFormError("")
        setEmails(prev =>
            prev.map((email, i) => (i === index ? value : email))
        )
    }

    const handleRemoveTeammate = (index) => {
        setFormError("")
        setEmails(prev => prev.filter((_, i) => i !== index))
    }

    const validateEmail = (email) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    }

    const handleSendInvites = async (e) => {
        e?.preventDefault()
        setFormError("")

        const trimmedEmails = emails.map(em => em.trim())
        const validEmails = trimmedEmails.filter(Boolean)

        if (validEmails.length === 0) {
            setFormError("Please enter at least one teammate's email address.")
            return
        }

        // Check format of all entered emails
        const invalidEmails = validEmails.filter(em => !validateEmail(em))
        if (invalidEmails.length > 0) {
            setFormError(`Please enter a valid email address for: ${invalidEmails.join(", ")}`)
            return
        }

        // Check for duplicates
        const uniqueEmails = new Set(validEmails.map(em => em.toLowerCase()))
        if (uniqueEmails.size !== validEmails.length) {
            setFormError("Each teammate email must be unique.")
            return
        }

        try {
            setIsSending(true)
            await sendTournamentInvites(validEmails, selectedTournament?.id, user?.id)

            toast.success(
                validEmails.length === 1
                    ? "Tournament invite sent! Teammate can confirm directly via email."
                    : `${validEmails.length} tournament invites sent! Teammates can confirm directly via email.`
            )
            queryClient.invalidateQueries({ queryKey: ["teamStatuses", user?.id] })
            onClose()
        } catch (error) {
            console.error("Failed to send tournament invites:", error)
            const msg = error?.response?.data?.message || "Failed to send invites. Please try again."
            setFormError(msg)
            toast.error(msg)
        } finally {
            setIsSending(false)
        }
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return "TBA"
        const d = new Date(dateStr)
        return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    }

    return (
        <div
            className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex justify-center items-center p-4 animate-fadeIn"
            onClick={onClose}
        >
            <div
                className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl shadow-emerald-950/40 flex flex-col relative max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-5 right-5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg p-1.5 transition cursor-pointer"
                    aria-label="Close modal"
                >
                    <XIcon className="w-4 h-4" />
                </button>

                {/* Header Badge & Title */}
                <div className="flex items-start gap-3.5 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
                        <UsersIcon className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white tracking-tight">
                            Assemble Your Team
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Invite teammates by email to confirm their roster spot.
                        </p>
                    </div>
                </div>

                {/* Tournament Info Capsule */}
                {selectedTournament && (
                    <div className="mb-5 p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider block">
                                Selected Tournament
                            </span>
                            <h4 className="text-sm font-semibold text-white truncate">
                                {selectedTournament.title || selectedTournament.name}
                            </h4>
                            <p className="text-[11px] text-slate-400 truncate">
                                {selectedTournament.venue || "Center Court Arena"} • {formatDate(selectedTournament.start_date || selectedTournament.startDate)}
                            </p>
                        </div>
                        {selectedTournament.prize && (
                            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold px-2.5 py-1 rounded-md whitespace-nowrap inline-flex items-center gap-1">
                                <TrophyIcon className="w-3.5 h-3.5" />
                                <span>{selectedTournament.prize}</span>
                            </span>
                        )}
                    </div>
                )}

                {/* Error Banner */}
                {formError && (
                    <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-2.5 rounded-xl flex items-center gap-2">
                        <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                        <span>{formError}</span>
                    </div>
                )}

                {/* Main Form */}
                <form onSubmit={handleSendInvites} className="space-y-4">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Teammate Invites ({emails.length}/{maxTeammates})
                            </label>
                            <span className="text-[11px] text-slate-500">
                                You + {emails.length} Teammate{emails.length > 1 ? "s" : ""}
                            </span>
                        </div>

                        {emails.map((email, index) => (
                            <div key={index} className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                                            <MailIcon className="w-4 h-4" />
                                        </div>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => handleEmailChange(index, e.target.value)}
                                            placeholder={`Teammate ${index + 1} Email (e.g. player@example.com)`}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                                            autoFocus={index === emails.length - 1 && emails.length > 1}
                                        />
                                    </div>

                                    {emails.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveTeammate(index)}
                                            className="p-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition cursor-pointer flex-shrink-0"
                                            title="Remove teammate"
                                        >
                                            <TrashIcon className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Add More Teammates Button */}
                    {emails.length < maxTeammates && (
                        <button
                            type="button"
                            onClick={handleAddTeammate}
                            className="w-full py-2.5 rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/50 hover:bg-emerald-500/5 text-slate-300 hover:text-emerald-400 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            <PlusIcon className="w-3.5 h-3.5" />
                            <span>Add Another Teammate</span>
                        </button>
                    )}

                    {/* Notice */}
                    <div className="bg-slate-800/30 rounded-xl p-3 border border-slate-800">
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                            Teammates will receive an email invitation with a confirmation link to claim their roster spot.
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-3 pt-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSending}
                            className="px-5 py-2.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 text-sm font-semibold transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSending}
                            className="px-6 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
                        >
                            {isSending ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>Sending Invites...</span>
                                </>
                            ) : (
                                <>
                                    <MailIcon className="w-4 h-4" />
                                    <span>Send Invites</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
