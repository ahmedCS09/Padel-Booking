import { useState, useEffect } from "react"
import { useSelector } from "react-redux"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js"
import toast from "react-hot-toast"
import {
    createTournamentPaymentIntent,
    confirmStripeTournamentPayment
} from "../services/tournamentService"
import { CheckCircleIcon, CreditCardIcon, XIcon } from "./Icons"

const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || import.meta.env.VITE_PUBLISHABLE_KEY
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null

function StripeTournamentPayForm({ userId, tournament, totalAmount, onSuccess }) {
    const stripe = useStripe()
    const elements = useElements()
    const [isPaying, setIsPaying] = useState(false)
    const [errorMsg, setErrorMsg] = useState("")

    const handlePay = async (e) => {
        e.preventDefault()
        if (!stripe || !elements) {
            setErrorMsg("Payment system is still initializing. Please wait a moment.")
            return
        }

        setIsPaying(true)
        setErrorMsg("")

        const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            redirect: "if_required",
        })

        if (error) {
            setErrorMsg(error.message || "Payment failed")
            setIsPaying(false)
            return
        }

        if (paymentIntent?.status === "succeeded") {
            try {
                await confirmStripeTournamentPayment(userId, tournament.id, paymentIntent.id)
                toast.success("Team entry fee paid and registration confirmed.")
                await onSuccess()
            } catch (err) {
                console.error("Tournament payment confirmation error:", err)
                setErrorMsg(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Payment succeeded, but recording registration failed."
                )
            } finally {
                setIsPaying(false)
            }
        } else {
            setIsPaying(false)
        }
    }

    return (
        <form onSubmit={handlePay} className="space-y-4 pt-2">
            <PaymentElement />
            {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-3 py-2 rounded-xl">
                    {errorMsg}
                </div>
            )}
            <button
                type="submit"
                disabled={!stripe || isPaying}
                className="w-full bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition cursor-pointer text-sm flex items-center justify-center gap-2"
            >
                {isPaying ? (
                    <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Processing Payment...</span>
                    </>
                ) : (
                    <span>Pay PKR {Math.round(totalAmount).toLocaleString()} & Lock In Team Spot</span>
                )}
            </button>
        </form>
    )
}

export default function TournamentCheckoutModal({ isOpen, onClose, tournament, teamStatus, onPaymentSuccess }) {
    const user = useSelector((state) => state.auth.user)

    const [clientSecret, setClientSecret] = useState("")
    const [totalAmount, setTotalAmount] = useState(5000)
    const [isLoadingIntent, setIsLoadingIntent] = useState(false)
    const [initError, setInitError] = useState("")

    useEffect(() => {
        if (!isOpen || !tournament || !user) return

        let isMounted = true
        setIsLoadingIntent(true)
        setInitError("")

        createTournamentPaymentIntent(user.id, tournament.id)
            .then((res) => {
                if (isMounted) {
                    setClientSecret(res.clientSecret)
                    setTotalAmount(Number(res.totalAmount) || 5000)
                }
            })
            .catch((err) => {
                if (isMounted) {
                    console.error("Failed to initialize tournament checkout:", err)
                    setInitError(err?.response?.data?.message || "Failed to initialize payment gateway.")
                }
            })
            .finally(() => {
                if (isMounted) setIsLoadingIntent(false)
            })

        return () => {
            isMounted = false
        }
    }, [isOpen, tournament, user])

    if (!isOpen || !tournament) return null

    return (
        <div
            className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 animate-fadeIn"
            onClick={onClose}
        >
            <div
                className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl shadow-emerald-950/50 flex flex-col relative max-h-[92vh] overflow-y-auto"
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

                {/* Header */}
                <div className="flex items-center gap-3.5 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
                        <CreditCardIcon className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">Finalize Team Entry</h2>
                        <p className="text-xs text-slate-400">All teammates confirmed. Complete entry payment to lock in your spot.</p>
                    </div>
                </div>

                {/* Tournament & Roster Summary Capsule */}
                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 mb-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider block">Tournament</span>
                            <h4 className="text-sm font-semibold text-white">{tournament.title}</h4>
                        </div>
                        <div className="text-right tabular-nums">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Entry Fee</span>
                            <span className="text-base font-bold text-emerald-400">
                                PKR {Math.round(totalAmount).toLocaleString()}
                            </span>
                        </div>
                    </div>

                    {/* Confirmed Roster Badges */}
                    {teamStatus?.approvals?.length > 0 && (
                        <div className="border-t border-slate-700/60 pt-2.5">
                            <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
                                <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Confirmed Team Roster ({teamStatus.approvals.length + 1} players)</span>
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                                <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] px-2.5 py-0.5 rounded-md font-medium">
                                    {user?.name || "Captain"} (Captain)
                                </span>
                                {teamStatus.approvals.map((app, idx) => (
                                    <span key={idx} className="bg-slate-700/60 border border-slate-600 text-slate-200 text-[11px] px-2.5 py-0.5 rounded-md font-medium">
                                        {app.invited_email}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Payment Gateway Form */}
                {isLoadingIntent ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
                        <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
                        <span className="text-xs">Connecting to secure Stripe gateway...</span>
                    </div>
                ) : initError ? (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-4 rounded-xl text-center">
                        <p className="font-semibold mb-1">Failed to load payment checkout</p>
                        <p>{initError}</p>
                    </div>
                ) : clientSecret && stripePromise ? (
                    <Elements stripe={stripePromise} options={{ clientSecret }}>
                        <StripeTournamentPayForm
                            userId={user.id}
                            tournament={tournament}
                            totalAmount={totalAmount}
                            onSuccess={async () => {
                                if (onPaymentSuccess) await onPaymentSuccess()
                                onClose()
                            }}
                        />
                    </Elements>
                ) : (
                    <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs p-4 rounded-xl text-center">
                        Stripe publishable key is not configured.
                    </div>
                )}
            </div>
        </div>
    )
}
