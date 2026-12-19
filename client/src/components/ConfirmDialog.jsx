import { useEffect } from "react"
import { AlertTriangleIcon } from "./Icons"

export default function ConfirmDialog({
    isOpen,
    title,
    message,
    confirmLabel = "Confirm",
    isLoading = false,
    onConfirm,
    onCancel
}) {
    useEffect(() => {
        if (!isOpen) return

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !isLoading) onCancel()
        }

        document.addEventListener("keydown", handleKeyDown)
        return () => document.removeEventListener("keydown", handleKeyDown)
    }, [isOpen, isLoading, onCancel])

    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isLoading) onCancel()
            }}
        >
            <section
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
                className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/20"
            >
                <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-rose-100">
                        <AlertTriangleIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 pt-0.5">
                        <h2 id="confirm-dialog-title" className="text-base font-bold text-slate-900">
                            {title}
                        </h2>
                        <p id="confirm-dialog-message" className="mt-1.5 text-sm leading-relaxed text-slate-600">
                            {message}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isLoading}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isLoading ? "Deleting..." : confirmLabel}
                    </button>
                </div>
            </section>
        </div>
    )
}
