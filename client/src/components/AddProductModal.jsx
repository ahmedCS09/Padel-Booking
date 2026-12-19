import { useState } from "react"
import toast from "react-hot-toast"
import { useForm } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import { uploadImage } from "../services/uploadService"
import { createProduct } from "../services/shopService"

const productSchema = yup.object({
    name: yup.string().trim().required("Product name is required").min(2, "Name must be at least 2 characters"),
    category: yup.string().required("Please select a category"),
    price: yup
        .number()
        .typeError("Price must be a valid number")
        .positive("Price must be greater than 0")
        .required("Product price is required"),
    quantity: yup
        .number()
        .typeError("Quantity must be a valid number")
        .integer("Quantity must be an integer")
        .min(0, "Quantity cannot be negative")
        .required("Product quantity is required"),
    description: yup.string().trim().optional()
})

export default function AddProductModal({ isOpen, onClose, onProductAdded }) {
    const [uploading, setUploading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [imageUrl, setImageUrl] = useState("")
    const [imagePublicId, setImagePublicId] = useState("")
    const [imageError, setImageError] = useState("")

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors }
    } = useForm({
        resolver: yupResolver(productSchema),
        defaultValues: {
            name: "",
            category: "",
            price: "",
            description: ""
        }
    })

    if (!isOpen) return null

    const handleFileChange = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        setImageError("")
        try {
            setUploading(true)
            const uploaded = await uploadImage(file)
            setImageUrl(uploaded.imageUrl || uploaded.url)
            setImagePublicId(uploaded.publicId || "")
        } catch (err) {
            console.error("Image upload failed:", err)
            setImageError("Failed to upload image. Please try again.")
        } finally {
            setUploading(false)
        }
    }

    const handleClose = () => {
        reset()
        setImageUrl("")
        setImagePublicId("")
        setImageError("")
        onClose?.()
    }

    const onSubmit = async (data) => {
        if (!imageUrl) {
            setImageError("Please upload a product image")
            return
        }

        setSubmitting(true)
        try {
            const productData = {
                ...data,
                price: Number(data.price),
                imageUrl,
                imagePublicId
            }

            await createProduct(productData);
            toast.success("Product created successfully!");
            onProductAdded?.();
            handleClose();
        } catch (error) {
            console.error("Failed to add product:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to add product")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4"
            onClick={handleClose}
        >
            <div
                className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="flex justify-between items-start pb-4 border-b border-gray-100 mb-5">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Add New Product</h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">Add gear or accessories to the store catalog</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Product Name */}
                    <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Product Name
                        </label>
                        <input
                            {...register("name")}
                            type="text"
                            placeholder="e.g. Bullpadel Vertex 03 Racket"
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                        />
                        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                    </div>

                    {/* Category & Price Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Category */}
                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                                Category
                            </label>
                            <select
                                {...register("category")}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition cursor-pointer"
                            >
                                <option value="" disabled>Choose Category</option>
                                <option value="Rackets">Rackets</option>
                                <option value="Kit Bags">Kit Bags</option>
                                <option value="Accessories">Accessories</option>
                            </select>
                            {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
                        </div>

                        {/* Price */}
                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                                Price (PKR)
                            </label>
                            <input
                                {...register("price")}
                                type="number"
                                step="0.01"
                                placeholder="e.g. 100"
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                            />
                            {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price.message}</p>}
                        </div>

                        {/* Quantity */}
                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                                Quantity
                            </label>
                            <input
                                {...register("quantity")}
                                type="number"
                                step="1"
                                placeholder="e.g. 10"
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                            />
                            {errors.quantity && <p className="text-red-500 text-xs mt-1">{errors.quantity.message}</p>}
                        </div>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Description
                        </label>
                        <textarea
                            {...register("description")}
                            rows={3}
                            placeholder="Provide specifications, materials, and features..."
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition resize-none"
                        />
                        {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
                    </div>

                    {/* Product Image */}
                    <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Product Image
                        </label>
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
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
                            onClick={handleClose}
                            className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || uploading}
                            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-sm transition shadow-sm cursor-pointer flex items-center gap-2"
                        >
                            {submitting ? "Adding..." : "Add Product"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
