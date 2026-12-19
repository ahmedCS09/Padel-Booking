import { useState } from "react"
import toast from "react-hot-toast"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { cancelBooking } from "../services/courtService"
import { AlertTriangleIcon, XIcon } from "./Icons"

const PRESET_REASONS = [
    "Schedule Conflict",
    "Bad Weather / Rain",
    "Player Injury / Unwell",
    "Accidental Booking",
    "Partner Unavailable"
]

export default function CancelModal({ isOpen, onClose, bookingId }) {
    const [reason, setReason] = useState("")
    const [errorMsg, setErrorMsg] = useState("")
    const queryClient = useQueryClient()

    const cancelMutation = useMutation({
        mutationFn: async ({ id, cancelReason }) => {
            return cancelBooking(id, cancelReason)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["bookings"] })
            toast.success("Court reservation cancelled successfully")
            setReason("")
            setErrorMsg("")
            onClose()
        },
        onError: (err) => {
            const msg = err?.response?.data?.message || err?.message || "Failed to cancel booking"
            setErrorMsg(msg)
            toast.error(msg)
        },
    })

    const handleSelectPreset = (preset) => {
        setReason(preset)
        setErrorMsg("")
    }

    const handleClose = () => {
        if (cancelMutation.isPending) return
        setReason("")
        setErrorMsg("")
        onClose()
    }

    const onSubmit = (e) => {
        e?.preventDefault()
        if (!reason.trim()) {
            setErrorMsg("Please provide a cancellation reason.")
            return
        }
        setErrorMsg("")
        cancelMutation.mutate({ id: bookingId, cancelReason: reason.trim() })
    }

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex justify-center items-center p-4 animate-fadeIn"
            onClick={handleClose}
        >
            <div
                className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl shadow-rose-950/20 flex flex-col relative max-h-[90vh] overflow-y-auto overscroll-contain"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close dialog"
                    className="absolute top-5 right-5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl p-1.5 transition cursor-pointer"
                >
                    <XIcon className="w-4 h-4" />
                </button>

                {/* Header */}
                <div className="flex items-start gap-4 mb-5">
                    <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                        <AlertTriangleIcon className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-white tracking-tight">
                            Cancel Court Reservation
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            This will cancel your reserved time slot and release the court for other players.
                        </p>
                    </div>
                </div>

                {/* Reason Presets */}
                <div className="mb-4">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                        Common Reasons
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                        {PRESET_REASONS.map((preset) => (
                            <button
                                key={preset}
                                type="button"
                                onClick={() => handleSelectPreset(preset)}
                                className={`text-[11px] font-semibold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                                    reason === preset
                                        ? "bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-sm"
                                        : "bg-slate-800/80 text-slate-400 border-slate-700 hover:border-slate-600 hover:text-slate-200"
                                }`}
                            >
                                {preset}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Custom Reason Textarea */}
                <div className="mb-5">
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                        Cancellation Note
                    </label>
                    <textarea
                        rows={3}
                        value={reason}
                        onChange={(e) => {
                            setReason(e.target.value)
                            if (errorMsg) setErrorMsg("")
                        }}
                        placeholder="Please describe why you are cancelling..."
                        className={`w-full bg-slate-800/80 border ${
                            errorMsg
                                ? "border-rose-500 ring-1 ring-rose-500"
                                : "border-slate-700 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                        } rounded-xl p-3 text-sm text-white placeholder-slate-500 focus:outline-none transition resize-none`}
                    />
                    {errorMsg && (
                        <p className="text-xs font-semibold text-rose-400 mt-1 flex items-center gap-1">
                            <span>⚠</span> {errorMsg}
                        </p>
                    )}
                </div>

                {/* Modal Actions */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={cancelMutation.isPending}
                        className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                        Keep Reservation
                    </button>
                    <button
                        type="button"
                        onClick={onSubmit}
                        disabled={cancelMutation.isPending}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold shadow-lg shadow-rose-900/30 transition active:scale-[0.98] cursor-pointer disabled:opacity-50 flex items-center gap-2"
                    >
                        {cancelMutation.isPending ? (
                            <>
                                <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>Cancelling...</span>
                            </>
                        ) : (
                            <span>Confirm Cancellation</span>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
