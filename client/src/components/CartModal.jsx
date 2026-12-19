import { getCartItems, updateCartQuantity } from "../services/shopService"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useSelector } from "react-redux"
import { useState } from "react"
import CheckoutProductModal from "./CheckoutProductModal"
import { ShoppingBagIcon, XIcon } from "./Icons"

export default function CartModal({ isOpen, onClose, onCheckout }) {

const [ checkoutOpen, setCheckoutOpen ] = useState(false);

    const user = useSelector((state) => state.auth.user)
    const queryClient = useQueryClient()

    const { data: cartItems, isLoading } = useQuery({
        queryKey: ["cart", user?.id],
        queryFn: () => getCartItems(user?.id),
        enabled: Boolean(isOpen && user?.id)
    })

const handleUpdateCartQuantity = async (productId, quantityChange) => {
  try {
    await updateCartQuantity(productId, quantityChange);
    await queryClient.invalidateQueries({ queryKey: ["cart", user?.id] });
  } catch (error) {
    console.error("Failed to update cart quantity:", error);
  }
};

const handleCheckoutProductModal = () => {
    onCheckout();
}

    if (!isOpen) return null

    return (
        <>
        <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-2xl max-w-lg w-full shadow-2xl relative flex flex-col max-h-[90vh] min-h-0 overflow-y-auto overscroll-contain"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                        <span className="text-lg">🛒</span>
                        <h2 className="text-lg font-bold text-gray-900">Your Cart</h2>
                        {cartItems?.length > 0 && (
                            <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full">
                                {cartItems.length}
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close cart"
                        className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg p-1.5 transition cursor-pointer"
                    >
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>

                {/* Items */}
                <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-gray-100 px-6">
                    {isLoading ? (
                        <p className="text-center text-sm text-gray-400 py-10">Loading cart...</p>
                    ) : !cartItems?.length ? (
                        <div className="text-center py-12">
                            <div className="w-12 h-12 rounded-xl bg-stone-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                                <ShoppingBagIcon className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-medium text-gray-500">Your cart is empty</p>
                        </div>
                    ) : (
                        cartItems.map((cart) => (
                            <div key={cart.id} className="flex items-center gap-4 py-4">
                                {/* Icon */}
                                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                                    <ShoppingBagIcon className="w-4 h-4" />
                                </div>
                                {/* Name & Price */}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate">{cart.name}</p>
                                    <p className="text-xs text-emerald-600 font-bold mt-0.5">PKR {Math.round(Number(cart.price))}</p>
                                </div>
                                {/* Qty controls */}
                                <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-2 py-1">
                                    <button
                                        onClick={() => handleUpdateCartQuantity(cart?.id, Number(cart?.quantity - 1))}
                                        className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:bg-white hover:shadow transition text-base font-bold cursor-pointer"
                                    >−</button>
                                    <span className="text-sm font-semibold text-gray-800 w-5 text-center">{cart.quantity}</span>
                                    <button
                                        onClick={() => handleUpdateCartQuantity(cart?.id, Number(cart?.quantity + 1))}
                                        className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:bg-white hover:shadow transition text-base font-bold cursor-pointer"
                                    >+</button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                {cartItems?.length > 0 && (
                    <>
                    <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-sm font-semibold text-gray-600">Total</span>
                            <span className="text-lg font-extrabold text-gray-900">
                                PKR {Math.round(cartItems.reduce((sum, c) => sum + Number(c.price) * Number(c.quantity), 0))}
                            </span>
                        </div>
                        <button
                            onClick={handleCheckoutProductModal}
                            className="w-full bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white font-bold py-2.5 rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-95 shadow-md shadow-emerald-500/30 cursor-pointer text-sm tracking-wide flex items-center justify-center gap-2"
                        >
                            <span>Checkout</span>
                            <span>→</span>
                        </button>
                    </div>
                    </>
                )}
            </div>
        </div>
            <CheckoutProductModal
            isOpen={checkoutOpen}
            onClose={() => setCheckoutOpen(false)}
        />
        </>
    )
}
