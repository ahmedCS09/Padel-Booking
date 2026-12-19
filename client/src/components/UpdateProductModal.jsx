import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { useQueryClient } from "@tanstack/react-query"
import { uploadImage } from "../services/uploadService"
import { updateProduct } from "../services/shopService"

export default function UpdateProductModal({ isOpen, onClose, product, editForm }) {
    const queryClient = useQueryClient()

    const activeProduct = product || editForm || {}

    const [uploading, setUploading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [imageUrl, setImageUrl] = useState("")
    const [imagePublicId, setImagePublicId] = useState("")
    const [imageError, setImageError] = useState("")
    const [errors, setErrors] = useState({})

    const [formData, setFormData] = useState({
        name: "",
        category: "",
        price: "",
        quantity: 0,
        description: ""
    })

    useEffect(() => {
        if (!isOpen) return

        const initial = product || editForm || {}
        setFormData({
            name: initial.name || "",
            category: initial.category || "",
            price: initial.price !== undefined && initial.price !== null ? initial.price : "",
            quantity: initial.quantity ?? 0,
            description: initial.description || ""
        })
        setImageUrl(initial.image_url || initial.imageUrl || "")
        setImagePublicId(initial.image_public_id || initial.imagePublicId || "")
        setImageError("")
        setErrors({})
    }, [isOpen, product, editForm])

    if (!isOpen) return null

    const handleFieldChange = (e) => {
        const { name, value } = e.target
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }))

        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }))
        }
    }

    const handleFileUpload = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        setImageError("")
        try {
            setUploading(true)
            const uploaded = await uploadImage(file)
            setImageUrl(uploaded.imageUrl || uploaded.url)
            setImagePublicId(uploaded.publicId || "")
        } catch (err) {
            console.error("Product image upload failed:", err)
            setImageError("Failed to upload image. Please try again.")
        } finally {
            setUploading(false)
        }
    }

    const validateForm = () => {
        const errs = {}
        if (!formData.name?.trim() || formData.name.trim().length < 2) {
            errs.name = "Product name must be at least 2 characters"
        }
        if (!formData.category) {
            errs.category = "Please select a category"
        }
        if (
            formData.price === "" ||
            formData.price === null ||
            isNaN(Number(formData.price)) ||
            Number(formData.price) <= 0
        ) {
            errs.price = "Price must be a valid number greater than 0"
        }
        if (
            formData.quantity === "" ||
            !Number.isInteger(Number(formData.quantity)) ||
            Number(formData.quantity) < 0
        ) {
            errs.quantity = "Quantity must be a whole number of 0 or more"
        }
        if (!imageUrl) {
            setImageError("Please provide or keep a product image")
            return false
        }
        setErrors(errs)
        return Object.keys(errs).length === 0
    }

    const handleUpdateProduct = async (e) => {
        e.preventDefault()

        if (!validateForm()) return

        const productId = activeProduct?.id
        if (!productId) {
            toast.error("Product ID is missing")
            return
        }

        setSubmitting(true)
        try {
            const payload = {
                name: formData.name.trim(),
                category: formData.category,
                price: Number(formData.price),
                quantity: Number(formData.quantity),
                description: formData.description?.trim() || "",
                imageUrl,
                imagePublicId
            }

            await updateProduct(productId, payload)
            queryClient.invalidateQueries({ queryKey: ["products"] })
            toast.success("Product updated successfully!")
            onClose()
        } catch (error) {
            console.error("Failed to update product:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to update product")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="flex justify-between items-start pb-4 border-b border-gray-100 mb-5">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                Admin Portal
                            </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">Update Product</h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                            Modify product details, pricing, category, and image
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleUpdateProduct} className="space-y-4">
                    {/* Product Name */}
                    <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Product Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleFieldChange}
                            placeholder="e.g. Bullpadel Vertex 03 Racket"
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                        />
                        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                    </div>

                    {/* Category & Price Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {/* Category */}
                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                                Category <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleFieldChange}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition cursor-pointer"
                            >
                                <option value="" disabled>Choose Category</option>
                                <option value="Rackets">Rackets</option>
                                <option value="Kit Bags">Kit Bags</option>
                                <option value="Accessories">Accessories</option>
                            </select>
                            {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
                        </div>

                        {/* Price */}
                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                                Price (PKR) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                step="1"
                                name="price"
                                value={Number(formData.price)}
                                onChange={handleFieldChange}
                                placeholder="e.g. 199.99"
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                            />
                            {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
                        </div>

                        {/* Quantity */}
                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                                Quantity <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                name="quantity"
                                value={formData.quantity}
                                onChange={handleFieldChange}
                                placeholder="e.g. 10"
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                            />
                            {errors.quantity && <p className="text-red-500 text-xs mt-1">{errors.quantity}</p>}
                        </div>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Description
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleFieldChange}
                            rows={3}
                            placeholder="Provide specifications, materials, and features..."
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition resize-none"
                        />
                    </div>

                    {/* Product Image */}
                    <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Product Image <span className="text-red-500">*</span>
                        </label>
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileUpload}
                                className="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                            />
                            {uploading && (
                                <span className="text-xs text-emerald-600 font-medium whitespace-nowrap animate-pulse">
                                    Uploading...
                                </span>
                            )}
                        </div>

                        {imageUrl && (
                            <div className="mt-3 relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                                <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setImageUrl("")
                                        setImagePublicId("")
                                    }}
                                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs shadow hover:bg-red-700 transition cursor-pointer"
                                    title="Remove image"
                                >
                                    ✕
                                </button>
                            </div>
                        )}
                        {imageError && <p className="text-red-500 text-xs mt-1">{imageError}</p>}
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || uploading}
                            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-sm transition shadow-sm cursor-pointer flex items-center gap-2"
                        >
                            {submitting ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
