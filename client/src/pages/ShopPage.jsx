import { useState } from "react"
import toast from "react-hot-toast"
import { Helmet } from "react-helmet-async"
import { useSelector } from "react-redux"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import Header from "../components/Header"
import Footer from "../components/Footer"
import AddProductModal from "../components/AddProductModal"
import { getAllProducts, deleteProduct, addToCart, getCartItems } from "../services/shopService"
import favIcon from "../assets/shopFavIcon.ico"
import UpdateProductModal from "../components/UpdateProductModal"
import ConfirmDialog from "../components/ConfirmDialog"
import CartButton from "../components/CartButton"
import CartModal from "../components/CartModal"
import CheckoutProductModal from "../components/CheckoutProductModal"
import { getAllOrders, getMyOrders, updateStatus } from "../services/paymentService"
import { PencilIcon, ShoppingBagIcon, TrashIcon } from "../components/Icons"
import InvoiceModal from "../components/InvoiceModal"

const CATEGORIES = [
    { key: "all", label: "All Items" },
    { key: "Rackets", label: "Rackets" },
    { key: "Kit Bags", label: "Kit Bags" },
    { key: "Accessories", label: "Accessories" }
]

export default function ShopPage() {
    const user = useSelector((state) => state.auth.user)
    const queryClient = useQueryClient()

    const [productModalOpen, setProductModalOpen] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [deletingId, setDeletingId] = useState(null)
    const [productToDelete, setProductToDelete] = useState(null)
    const [updateModalOpen, setUpdateModalOpen] = useState(false);
    const [editForm, setEditForm] = useState({});
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [cartModalOpen, setCartModalOpen] = useState(false);
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
    const [invoiceModal, setInvoiceModal] = useState(false);
    const [invoiceOrderId, setInvoiceOrderId] = useState(null);

    const { data: products, isLoading: productsLoading } = useQuery({
        queryKey: ["products"],
        queryFn: getAllProducts
    })

    const { data: orders = [], isLoading: ordersLoading, isError: ordersError } = useQuery({
        queryKey: ["orders", user?.id, user?.role],
        queryFn: async () => {
            const response = user?.role === "admin"
                ? await getAllOrders()
                : await getMyOrders(user?.id)
            const orderList = Array.isArray(response) ? response : response?.data
            if (!Array.isArray(orderList)) {
                throw new Error("Orders API returned an invalid response.")
            }
            return orderList.filter((order) => order.status !== "cancelled")
        },
        enabled: Boolean(user?.id)
    })

    const { data: cartItems = [] } = useQuery({
        queryKey: ["cart", user?.id],
        queryFn: () => getCartItems(user?.id),
        enabled: Boolean(user?.id)
    })

    const handleCheckout = () => {
        setCheckoutModalOpen(true);
        setCartModalOpen(false);
    }

    const handleUpdateStatus = async (id, status) => {
        try {
            await updateStatus(id, status)
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["orders", user?.id, user?.role] }),
                status === "delivered"
                    ? queryClient.invalidateQueries({ queryKey: ["products"] })
                    : Promise.resolve()
            ])
            toast.success(`Order status updated to ${status}`)
        } catch (error) {
            console.error("Failed to update status:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to update status")
        }
    }

    const productsList = Array.isArray(products) ? products : (products?.data || [])

    const ordersList = Array.isArray(orders) ? orders : (orders?.data || [])

    const filteredProducts = productsList.filter((product) => {
        const matchesCategory =
            selectedCategory === "all" ||
            (product.category || "").toLowerCase() === selectedCategory.toLowerCase()

        const query = searchQuery.trim().toLowerCase()
        const matchesSearch =
            !query ||
            (product.name || "").toLowerCase().includes(query) ||
            (product.category || "").toLowerCase().includes(query) ||
            (product.description || "").toLowerCase().includes(query)

        return matchesCategory && matchesSearch
    })

    const handleAddToCart = async (product) => {
        if (!user) {
            toast.error("Please log in to add items to your cart.")
            return
        }

        try {
            await addToCart({ userId: user.id, productName: product.name, productId: product.id, productPrice: product.price })
            queryClient.invalidateQueries({ queryKey: ["cart", user.id] })
            toast.success(`Added ${product.name} to cart!`)
            setCartModalOpen(true)
        } catch (error) {
            console.error("Error adding to cart:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to add to cart")
        }
    }

    const handleOpenUpdate = (product) => {
        setUpdateModalOpen(true);
        setSelectedProduct(product);
        setEditForm(product)
    }

    const handleDeleteProduct = (id, name) => {
        setProductToDelete({ id, name })
    }

    const confirmDeleteProduct = async () => {
        if (!productToDelete) return
        const { id } = productToDelete
        try {
            setDeletingId(id)
            await deleteProduct(id)
            queryClient.invalidateQueries({ queryKey: ["products"] })
            setProductToDelete(null)
            toast.success("Product deleted successfully")
        } catch (error) {
            console.error("Failed to delete product:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to delete product")
        } finally {
            setDeletingId(null)
        }
    }

    const handleViewInvoice = (orderId) => {   
        setInvoiceModal(true)
        setInvoiceOrderId(orderId)
    }

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-gray-900 font-sans">
            <Helmet>
                <title>Padel Pulse | Pro Shop & Gear</title>
                <link rel="icon" href={`${favIcon}?v=1`} />
            </Helmet>

            <Header />

            {user && (
                <CartButton
                    onClick={() => setCartModalOpen(true)}
                    count={cartItems?.length}
                />
            )}

            {/* Hero Banner */}
            <section className="bg-slate-950 text-white border-b border-slate-800 py-12 md:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400 block mb-2">
                                Equipment &amp; Apparel
                            </span>
                            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                                Pro Shop
                            </h1>
                            <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-xl">
                                Match-grade padel rackets, kit bags, pressurized balls, and court accessories.
                            </p>
                        </div>

                        {/* Category filter pills in Hero */}
                        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
                            {CATEGORIES.map((cat) => (
                                <button
                                    key={cat.key}
                                    onClick={() => setSelectedCategory(cat.key)}
                                    className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition cursor-pointer ${selectedCategory.toLowerCase() === cat.key.toLowerCase()
                                        ? "bg-emerald-800 text-white"
                                        : "text-slate-300 hover:text-white"
                                        }`}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Search and Action Bar */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10 w-full">
                <div className="bg-white rounded-2xl shadow-xl border border-gray-200/80 p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between items-center">
                    {/* Search Input */}
                    <div className="relative w-full md:w-96">
                        <input
                            type="text"
                            placeholder="Search by product name, category, or features..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                        />
                        <svg
                            className="w-5 h-5 text-gray-400 absolute left-3 top-3"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                        </svg>
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery("")}
                                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 text-sm cursor-pointer"
                                title="Clear search"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {/* Counter & Admin Add Button */}
                    <div className="flex items-center gap-4 text-xs font-semibold text-gray-500 w-full md:w-auto justify-between md:justify-end">
                        <span>
                            Showing {filteredProducts.length} {filteredProducts.length === 1 ? "Product" : "Products"}
                        </span>
                        {user?.role === "admin" && (
                            <button
                                onClick={() => setProductModalOpen(true)}
                                className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                            >
                                <span>+</span> Add Product
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* Products Grid */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
                {productsLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {Array.from({ length: 8 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="bg-white rounded-2xl h-80 animate-pulse border border-gray-200"
                            />
                        ))}
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-stone-200 max-w-md mx-auto">
                        <div className="w-11 h-11 bg-stone-100 text-slate-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                            <ShoppingBagIcon className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mb-1">No Products Found</h3>
                        <p className="text-xs text-slate-500">
                            {searchQuery || selectedCategory !== "all"
                                ? "Try adjusting your search query or selecting a different category."
                                : "No products available in the catalog yet."}
                        </p>
                        {user?.role === "admin" && (
                            <button
                                onClick={() => setProductModalOpen(true)}
                                className="mt-4 bg-emerald-800 hover:bg-emerald-900 text-white px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer"
                            >
                                + Add First Product
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredProducts.map((product) => (
                            <div
                                key={product.id}
                                className="bg-white rounded-xl overflow-hidden border border-stone-200 shadow-xs hover:shadow-md hover:border-stone-300 transition-all duration-200 flex flex-col"
                            >
                                {/* Product Image */}
                                <div className="relative h-52 bg-stone-100 overflow-hidden border-b border-stone-200">
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className="w-full h-full object-cover object-center"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                            <ShoppingBagIcon className="w-10 h-10" />
                                        </div>
                                    )}

                                    {/* Category Badge */}
                                    <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-sm px-2.5 py-1 rounded-md text-[11px] font-semibold text-emerald-400">
                                        {product.category || "Gear"}
                                    </div>

                                    {/* Admin Actions */}
                                    {user?.role === "admin" && (
                                        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenUpdate(product)}
                                                className="bg-slate-950/85 hover:bg-slate-950 text-white px-2.5 py-1 rounded-md backdrop-blur-sm text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1 border border-white/15"
                                                title="Edit product"
                                            >
                                                <PencilIcon className="w-3 h-3" />
                                                <span>Edit</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteProduct(product.id, product.name)}
                                                disabled={deletingId === product.id}
                                                className="bg-rose-700/90 hover:bg-rose-700 text-white p-1.5 rounded-md backdrop-blur-sm transition cursor-pointer flex items-center"
                                                title="Delete product"
                                            >
                                                <TrashIcon className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Body Content */}
                                <div className="p-5 flex-1 flex flex-col justify-between">
                                    <div>
                                        <h3 className="font-bold text-base text-gray-900 mb-1 line-clamp-1">
                                            {product.name}
                                        </h3>
                                        <p className="text-xs text-gray-500 line-clamp-2 min-h-[32px] mb-4">
                                            {product.description || "Official high-quality padel equipment."}
                                        </p>
                                    </div>

                                    <div className="mb-4">
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${Number(product.quantity) > 0
                                            ? "bg-emerald-50 text-emerald-800"
                                            : "bg-rose-50 text-rose-700"
                                            }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${Number(product.quantity) > 0 ? "bg-emerald-500" : "bg-rose-500"
                                                }`} />
                                            {Number(product.quantity) > 0
                                                ? `${Number(product.quantity).toLocaleString()} in stock`
                                                : "Out of stock"}
                                        </span>
                                    </div>

                                    {/* Price and Action */}
                                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                                        <div>
                                            <span className="text-xs text-gray-400 block">Price</span>
                                            <span className="text-xl font-extrabold text-gray-900">
                                                PKR {Number(product.price)}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => handleAddToCart(product)}
                                            disabled={Number(product.quantity) <= 0}
                                            className="bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold px-4 py-2 rounded-xl text-xs transition shadow-sm cursor-pointer"
                                        >
                                            {Number(product.quantity) > 0 ? "Add to Cart" : "Unavailable"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Orders Section */}
            {user && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20 w-full">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">
                                {user?.role === "admin" ? "All Customer Orders" : "My Orders"}
                            </h2>
                            <p className="text-xs text-gray-500 mt-1">
                                {user?.role === "admin"
                                    ? "Manage and update delivery statuses for all store orders"
                                    : "Track the status of your recent padel gear orders"}
                            </p>
                        </div>
                        {ordersList?.length > 0 && (
                            <span className="text-xs font-semibold text-gray-500 bg-white border border-gray-200 px-3 py-1 rounded-full shadow-sm">
                                {ordersList.length} {ordersList.length === 1 ? "Order" : "Orders"}
                            </span>
                        )}
                    </div>

                    {ordersError ? (
                        <div className="text-center text-sm text-red-500 py-10 bg-white rounded-2xl border border-gray-200">
                            Failed to load orders. Please try again.
                        </div>
                    ) : ordersLoading ? (
                        <div className="text-center text-sm text-gray-400 py-10 bg-white rounded-2xl border border-gray-200">
                            Loading orders...
                        </div>
                    ) : !ordersList?.length ? (
                        <div className="text-center text-sm text-gray-500 py-10 bg-white rounded-2xl border border-gray-200">
                            No Orders Found
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {ordersList.map((order) => (
                                <div
                                    key={order.id}
                                    className="border border-gray-200 rounded-2xl p-4 bg-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                                >
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-gray-900">
                                                Order #{order.id}
                                            </span>
                                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 capitalize">
                                                {order.status?.replace("_", " ")}
                                            </span>
                                        </div>

                                        {order.created_at && (
                                            <p className="text-xs text-gray-400">
                                                {new Date(order.created_at).toLocaleDateString("en-US", {
                                                    year: "numeric",
                                                    month: "short",
                                                    day: "numeric",
                                                })}
                                            </p>
                                        )}

                                        <p
                                            title={[order.address, order.city].filter(Boolean).join(", ") || undefined}
                                            className="h-8 overflow-hidden text-xs leading-4 text-gray-600 line-clamp-2"
                                        >
                                            {[order.address, order.city].filter(Boolean).join(", ")}
                                        </p>
                                    </div>

                                    <button onClick={() => handleViewInvoice(order.id)} className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white transition cursor-pointer">
                                        View Invoice
                                    </button>

                                    <div className="flex items-center justify-between sm:justify-end gap-4">
                                        {order.payment_method && (
                                            <span className="text-xs font-medium text-gray-500 uppercase">
                                                {order.payment_method}
                                            </span>
                                        )}
                                        <span className="text-base font-extrabold text-gray-900">
                                            PKR {Math.round(Number(order.total_amount || 0))}
                                        </span>
                                    </div>

                                    {user?.role !== "admin" &&
                                        Number(order.user_id) === Number(user?.id) &&
                                        ["pending", "paid"].includes(order.status) && (
                                        <button
                                            onClick={() => handleUpdateStatus(order.id, "cancelled")}
                                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                    )}

                                    {user?.role === "admin" && (
                                        <div className="flex items-center gap-2 pt-2 border-t border-gray-100 sm:border-0 sm:pt-0">
                                            <span className="text-xs text-gray-500 font-medium">Status:</span>
                                            <button
                                                onClick={() => handleUpdateStatus(order.id, "shipped")}
                                                disabled={order.status === "shipped" || order.status === "delivered"}
                                                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition cursor-pointer"
                                            >
                                                Shipped
                                            </button>
                                            <button
                                                onClick={() => handleUpdateStatus(order.id, "delivered")}
                                                disabled={order.status === "delivered"}
                                                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition cursor-pointer"
                                            >
                                                Delivered
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Admin Add Product Modal */}
            <AddProductModal
                isOpen={productModalOpen}
                onClose={() => setProductModalOpen(false)}
                onProductAdded={() => queryClient.invalidateQueries({ queryKey: ["products"] })}
            />

            {/* Admin Update Product Modal */}
            {updateModalOpen && (
                <UpdateProductModal
                    isOpen={updateModalOpen}
                    onClose={() => {
                        setUpdateModalOpen(false);
                        setSelectedProduct(null);
                    }}
                    product={selectedProduct}
                    editForm={editForm}
                />
            )}

            <CartModal
                isOpen={cartModalOpen}
                onClose={() => setCartModalOpen(false)}
                onCheckout={handleCheckout}
            />

            <CheckoutProductModal
                isOpen={checkoutModalOpen}
                onClose={() => setCheckoutModalOpen(false)}
            />

            <InvoiceModal
                isOpen={invoiceModal}
                onClose={() => setInvoiceModal(false)}
                orderId={invoiceOrderId}
                isAdmin={user?.role === "admin"}
            />

            <ConfirmDialog
                isOpen={Boolean(productToDelete)}
                title="Delete product?"
                message={`This will permanently remove ${productToDelete?.name || "this product"} from the shop.`}
                confirmLabel="Delete product"
                isLoading={deletingId === productToDelete?.id}
                onConfirm={confirmDeleteProduct}
                onCancel={() => setProductToDelete(null)}
            />

            <Footer />
        </div>
    )
}
