import { useState } from "react";
import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { getCartItems } from "../services/shopService";
import CartModal from "./CartModal";
import CheckoutProductModal from "./CheckoutProductModal";

export default function CartButton({ count }) {
    const [cartModalOpen, setCartModalOpen] = useState(false);
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

    const user = useSelector((state) => state.auth.user);

    const { data: cartItems = [] } = useQuery({
        queryKey: ["cart", user?.id],
        queryFn: () => getCartItems(user?.id),
        enabled: Boolean(user?.id)
    });

    const handleCheckout = () => {
        setCheckoutModalOpen(true);
        setCartModalOpen(false);
    }

    return (
        <>
            <button
                onClick={() => setCartModalOpen(true)}
                className="fixed top-20 right-4 z-50 flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white px-4 py-2.5 rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                </svg>

                <span className="font-semibold text-sm">Cart</span>

                {count > 0 && (
                    <span className="bg-white text-pink-600 text-xs font-extrabold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1 leading-none">
                        {count}
                    </span>
                )}
            </button>

            <CartModal
                isOpen={cartModalOpen}
                onClose={() => setCartModalOpen(false)}
                onCheckout={handleCheckout}
            />

            <CheckoutProductModal
                isOpen={checkoutModalOpen}
                onClose={() => setCheckoutModalOpen(false)}
            />
        </>
    );
}
