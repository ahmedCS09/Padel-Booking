import { useState } from "react"
import { courtBooking, createCourtPaymentIntent, confirmStripeCourtBooking } from "../services/courtService"
import { useSelector } from "react-redux"
import { useNavigate } from "react-router"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js"
import toast from "react-hot-toast"
import { CreditCardIcon, CheckCircleIcon, XIcon } from "./Icons"
import { getCourtPackageHourlyRate } from "../utils/courtPricing"

const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || import.meta.env.VITE_PUBLISHABLE_KEY
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null

function StripeCourtBookingForm({ userId, courtId, bookingData, totalPrice, onSuccess }) {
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
                await confirmStripeCourtBooking(userId, courtId, paymentIntent.id, bookingData)
                await onSuccess()
            } catch (err) {
                console.error("Court booking confirmation error:", err)
                setErrorMsg(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Payment succeeded, but saving the booking failed."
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
            {errorMsg && <p className="text-xs text-red-600 font-medium">{errorMsg}</p>}
            <button
                type="submit"
                disabled={!stripe || isPaying}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-sm shadow-md"
            >
                {isPaying ? "Processing Card Payment..." : `Pay PKR ${Math.round(totalPrice)} & Confirm`}
            </button>
        </form>
    )
}

export default function CheckoutModal({ isOpen, onClose, court, bookingData }) {
    const navigate = useNavigate()
    const user = useSelector((state) => state.auth.user)

    const [COVSelected, setCOVSelected] = useState(false) // false = Card (Stripe), true = Cash on Visit
    const [clientSecret, setClientSecret] = useState("")
    const [isCreatingIntent, setIsCreatingIntent] = useState(false)
    const [submittingCOV, setSubmittingCOV] = useState(false)

    if (!isOpen || !bookingData) return null

    const durationHours = (Number(bookingData?.duration) || 60) / 60
    const hourlyRate = getCourtPackageHourlyRate(
        bookingData?.timePeriod,
        bookingData?.date
    )
    const totalPrice = hourlyRate * durationHours

    const handleCreatePaymentIntent = async () => {
        try {
            setIsCreatingIntent(true)
            const res = await createCourtPaymentIntent(
                user?.id,
                court?.id,
                Math.round(totalPrice)
            )
            setClientSecret(res.clientSecret)
        } catch (error) {
            console.error("Failed to create court payment intent:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to initialize court payment")
        } finally {
            setIsCreatingIntent(false)
        }
    }

    const handleBookCOV = async () => {
        try {
            setSubmittingCOV(true)
            const response = await courtBooking(user?.id, court?.id, {
                ...bookingData,
                userId: user?.id,
                courtId: court?.id,
                paymentMethod: "cash_on_visit",
                paymentStatus: "pending",
                totalPrice: Math.round(totalPrice)
            })
            const message = response?.message || response?.data?.message || "Court booked successfully!"
            toast.success(message)
            onClose()
            navigate("/bookings")
        } catch (error) {
            toast.error(error?.response?.data?.message || error?.message || "Failed to book court")
        } finally {
            setSubmittingCOV(false)
        }
    }

    const handleSuccessPaid = () => {
        toast.success("Court booking confirmed and payment completed!")
        onClose()
        navigate("/bookings")
    }

    const details = [
        { label: "Date", value: bookingData.date },
        { label: "Period", value: bookingData.timePeriod },
        { label: "Time Slot", value: bookingData.timeSlot, fullWidth: true },
        { label: "Duration", value: `${bookingData.duration} mins` },
        { label: "Match Type", value: bookingData.matchType },
        { label: "Gender", value: bookingData.gender },
        { label: "Age Range", value: bookingData.ageRange },
        { label: "Player Limit", value: `${bookingData.playerLimit} players` }
    ]

    return (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-stone-200 flex flex-col max-h-[90vh] overflow-y-auto">

                {/* Header */}
                <div className="flex justify-between items-start pb-4 border-b border-stone-200 mb-5">
                    <div>
                        <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider">
                            Court Reservation
                        </span>
                        <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">Checkout & Payment</h2>
                        {court?.name && (
                            <p className="text-xs text-slate-500 mt-0.5">
                                {court.name} {court.venue ? `• ${court.venue}` : ""}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close checkout modal"
                        className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-stone-100 transition cursor-pointer"
                    >
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>

                {/* Booking Details Grid */}
                <div className="grid grid-cols-2 gap-3 bg-stone-50 p-4 rounded-xl border border-stone-200 mb-5">
                    {details.map((item) => (
                        <div key={item.label} className={`flex flex-col ${item.fullWidth ? "col-span-2" : ""}`}>
                            <span className="text-[11px] text-slate-500 font-medium">{item.label}</span>
                            <span className="text-sm font-semibold text-slate-900 break-words">
                                {item.value || "—"}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Total Price Summary */}
                <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-100 rounded-xl mb-5">
                    <div>
                        <span className="text-xs text-emerald-800 font-semibold block">Total Booking Fee</span>
                        <span className="text-xs text-gray-500">PKR {Math.round(hourlyRate)} / hr × {durationHours} hr</span>
                    </div>
                    <span className="text-2xl font-extrabold text-emerald-900">
                        PKR {Math.round(totalPrice)}
                    </span>
                </div>

                {/* Payment Method Switcher */}
                <div className="mb-5">
                    <p className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Select Payment Method</p>
                    <div className="grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            onClick={() => {
                                setCOVSelected(false)
                                setClientSecret("")
                            }}
                            className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-2 ${!COVSelected
                                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                }`}
                        >
                            <CreditCardIcon className="w-4 h-4" />
                            <span>Card (Stripe)</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setCOVSelected(true)
                                setClientSecret("")
                            }}
                            className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-2 ${COVSelected
                                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                }`}
                        >
                            <CheckCircleIcon className="w-4 h-4" />
                            <span>Cash on Visit</span>
                        </button>
                    </div>
                </div>

                {/* Method Actions / Forms */}
                {COVSelected ? (
                    /* Cash on Visit section */
                    <div className="space-y-4 pt-2 border-t border-gray-100">
                        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-gray-600 leading-relaxed">
                            <p className="font-bold text-gray-800 mb-1 flex items-center gap-1.5">
                                <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-700" />
                                <span>Pay at Venue Reception</span>
                            </p>
                            <span>No advance payment required online. You can pay <strong>PKR {Math.round(totalPrice)}</strong> in cash when you arrive at the arena counter for your match.</span>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleBookCOV}
                                disabled={submittingCOV}
                                className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold shadow-md transition cursor-pointer"
                            >
                                {submittingCOV ? "Reserving Slot..." : "Confirm Booking (Cash on Visit)"}
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Card (Stripe) section */
                    <div className="space-y-4 pt-2 border-t border-gray-100">
                        {!clientSecret ? (
                            <div>
                                <p className="text-xs text-gray-500 mb-3">
                                    Instant automated slot confirmation. Pay safely via Stripe credit or debit card.
                                </p>
                                <div className="flex items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCreatePaymentIntent}
                                        disabled={isCreatingIntent}
                                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold shadow-md transition cursor-pointer"
                                    >
                                        {isCreatingIntent ? "Initializing Stripe..." : `Proceed to Card Payment (PKR ${Math.round(totalPrice)})`}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <Elements stripe={stripePromise} options={{ clientSecret }}>
                                <StripeCourtBookingForm
                                    userId={user?.id}
                                    courtId={court?.id}
                                    bookingData={bookingData}
                                    totalPrice={totalPrice}
                                    onSuccess={handleSuccessPaid}
                                />
                            </Elements>
                        )}
                    </div>
                )}

            </div>
        </div>
    )
}

