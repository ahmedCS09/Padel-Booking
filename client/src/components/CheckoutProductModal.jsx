import { useState } from "react"
import toast from "react-hot-toast"
import { getCartItems } from "../services/shopService"
import { createPaymentIntent, confirmStripeOrder, createOrderCOD } from "../services/paymentService"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useSelector } from "react-redux"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js"
import { useForm } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import { CheckCircleIcon, CreditCardIcon, ShoppingBagIcon, XIcon } from "./Icons"

const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || import.meta.env.VITE_PUBLISHABLE_KEY
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null

function StripeCheckoutForm({ userId, total, onSuccess }) {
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
                await confirmStripeOrder(userId, paymentIntent.id)
                await onSuccess()
                await queryClient.invalidateQueries({ queryKey: ["orders", user.id, user.role] })
            } catch (err) {
                console.error("Order confirmation error:", err)
                setErrorMsg(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Payment succeeded, but saving the order failed."
                )
            } finally {
                setIsPaying(false)
            }
        } else {
            setIsPaying(false)
        }
    }

    return (
        <form onSubmit={handlePay} className="space-y-4">
            <PaymentElement />
            {errorMsg && <p className="text-xs text-red-600 font-medium">{errorMsg}</p>}
            <button
                type="submit"
                disabled={!stripe || isPaying}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-sm"
            >
                {isPaying ? "Processing Payment..." : `Pay PKR ${Math.round(total)}`}
            </button>
        </form>
    )
}

export default function CheckoutProductModal({ isOpen, onClose }) {
    const user = useSelector((state) => state.auth.user)
    const queryClient = useQueryClient()
    const [clientSecret, setClientSecret] = useState("")
    const [isCreatingIntent, setIsCreatingIntent] = useState(false)
    const [CODSelected, setCODSelected] = useState(false)
    const [isSubmittingCOD, setIsSubmittingCOD] = useState(false)

    const { data: cartItems, isLoading: cartItemsLoading, isError: cartItemsError } = useQuery({
        queryKey: ["cart", user?.id],
        queryFn: () => getCartItems(user?.id),
        enabled: Boolean(isOpen && user?.id),
    })

    const handleClose = () => {
        setClientSecret("")
        setCODSelected(false)
        onClose()
    }

    const CODSchema = yup.object({
        name: yup.string().required("Name is required"),
        email: yup.string().email("Invalid email").required("Email is required"),
        phone: yup.string().required("Phone is required"),
        address: yup.string().required("Address is required"),
        city: yup.string().required("City is required"),
        postalCode: yup.string().required("Postal Code is required"),
    })

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: yupResolver(CODSchema),
        values: {
            name: user?.name || "",
            email: user?.email || "",
            phone: "",
            address: "",
            city: "",
            postalCode: "",
        },
    })

    const handleCODSubmit = async (data) => {
        if (!user?.id) {
            toast.error("Please log in to place an order.")
            return
        }
        try {
            setIsSubmittingCOD(true)
            await createOrderCOD({ ...data, userId: user.id })
            await queryClient.invalidateQueries({ queryKey: ["cart", user.id] })
            await queryClient.invalidateQueries({ queryKey: ["orders", user.id, user.role] })
            handleClose()
            toast.success("Order placed successfully via Cash on Delivery!")
        } catch (error) {
            console.error("COD Order error:", error)
            toast.error(error?.response?.data?.message || error?.message || "Error placing order")
        } finally {
            setIsSubmittingCOD(false)
        }
    }

    const handleCreateOrder = async () => {
        if (!user?.id) return
        try {
            setIsCreatingIntent(true)
            const response = await createPaymentIntent(user.id)
            setClientSecret(response.clientSecret)
        } catch (error) {
            console.error("Order creation error:", error)
            toast.error(error?.response?.data?.message || error?.message || "Error creating order")
        } finally {
            setIsCreatingIntent(false)
        }
    }

    const handleOrderSuccess = async () => {
        await queryClient.invalidateQueries({ queryKey: ["cart", user?.id] })
        handleClose()
    }

    if (!isOpen) return null

    const total = Array.isArray(cartItems)
        ? cartItems.reduce((sum, c) => sum + Number(c.price) * Number(c.quantity), 0)
        : 0

    return (
        <div
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex justify-center items-center p-4"
            onClick={handleClose}
        >
            <div
                className="bg-white rounded-2xl max-w-lg w-full shadow-2xl flex flex-col max-h-[90vh] min-h-0 overflow-y-auto overscroll-contain"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                        <ShoppingBagIcon className="w-4 h-4 text-emerald-700" />
                        <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Close order summary"
                        className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg p-1.5 transition cursor-pointer"
                    >
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 min-h-0 overflow-y-auto px-6 py-2 divide-y divide-gray-100">
                    {cartItemsError ? (
                        <p className="text-center text-sm text-red-500 py-10">Failed to load items.</p>
                    ) : cartItemsLoading ? (
                        <p className="text-center text-sm text-gray-400 py-10">Loading...</p>
                    ) : (
                        cartItems?.map((cart) => (
                            <div key={cart.id} className="flex items-center justify-between gap-4 py-3.5">
                                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                                    <ShoppingBagIcon className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate">{cart.name}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">Qty: {cart.quantity}</p>
                                </div>
                                <p className="text-sm font-bold text-emerald-600 whitespace-nowrap">
                                    PKR {Math.round(Number(cart.price) * Number(cart.quantity))}
                                </p>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                {cartItems?.length > 0 && (
                    <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="text-sm font-semibold text-gray-600">Total</span>
                            <span className="text-lg font-extrabold text-gray-900">
                                PKR {Math.round(total)}
                            </span>
                        </div>

                        {/* Payment Method Switcher */}
                        <div>
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Payment Method</p>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCODSelected(false)}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                                        !CODSelected
                                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                            : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                    }`}
                                >
                                    <CreditCardIcon className="w-3.5 h-3.5" />
                                    <span>Card (Stripe)</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCODSelected(true)}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                                        CODSelected
                                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                            : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                    }`}
                                >
                                    <CheckCircleIcon className="w-3.5 h-3.5" />
                                    <span>Cash on Delivery</span>
                                </button>
                            </div>
                        </div>

                        {/* COD Form */}
                        {CODSelected ? (
                            <form onSubmit={handleSubmit(handleCODSubmit)} className="space-y-2.5">
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <input
                                            type="text"
                                            placeholder="Full Name"
                                            {...register("name")}
                                            className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                                        />
                                        {errors.name && <p className="text-[10px] text-red-500 mt-0.5">{errors.name.message}</p>}
                                    </div>
                                    <div>
                                        <input
                                            type="email"
                                            placeholder="Email Address"
                                            {...register("email")}
                                            className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                                        />
                                        {errors.email && <p className="text-[10px] text-red-500 mt-0.5">{errors.email.message}</p>}
                                    </div>
                                </div>

                                <div>
                                    <input
                                        type="tel"
                                        placeholder="Phone Number"
                                        {...register("phone")}
                                        className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                                    />
                                    {errors.phone && <p className="text-[10px] text-red-500 mt-0.5">{errors.phone.message}</p>}
                                </div>

                                <div>
                                    <input
                                        type="text"
                                        placeholder="Delivery Address"
                                        {...register("address")}
                                        className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                                    />
                                    {errors.address && <p className="text-[10px] text-red-500 mt-0.5">{errors.address.message}</p>}
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <input
                                            type="text"
                                            placeholder="City"
                                            {...register("city")}
                                            className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                                        />
                                        {errors.city && <p className="text-[10px] text-red-500 mt-0.5">{errors.city.message}</p>}
                                    </div>
                                    <div>
                                        <input
                                            type="text"
                                            placeholder="Postal Code"
                                            {...register("postalCode")}
                                            className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                                        />
                                        {errors.postalCode && <p className="text-[10px] text-red-500 mt-0.5">{errors.postalCode.message}</p>}
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmittingCOD}
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-xs mt-2"
                                >
                                    {isSubmittingCOD ? "Placing Order..." : `Place COD Order (PKR ${Math.round(total)})`}
                                </button>
                            </form>
                        ) : (
                            /* Card / Stripe Form */
                            !clientSecret ? (
                                <button
                                    type="button"
                                    onClick={handleCreateOrder}
                                    disabled={isCreatingIntent}
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-sm"
                                >
                                    {isCreatingIntent ? "Initializing Checkout..." : "Pay with Card"}
                                </button>
                            ) : (
                                <Elements stripe={stripePromise} options={{ clientSecret }}>
                                    <StripeCheckoutForm
                                        userId={user?.id}
                                        total={total}
                                        onSuccess={handleOrderSuccess}
                                    />
                                </Elements>
                            )
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}