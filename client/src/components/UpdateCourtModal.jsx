import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { useQueryClient } from "@tanstack/react-query"
import { updateCourt } from "../services/courtService"
import { uploadImage } from "../services/uploadService"

const AMENITIES_LIST = [
    "Climate Controlled",
    "LED Floodlights",
    "Racket Rentals",
    "Locker Rooms",
    "Free Parking",
    "Cafe & Bar"
]

export default function UpdateCourtModal({ isOpen, onClose, court, editForm }) {
    const queryClient = useQueryClient()

    const activeCourt = court || editForm || {}

    const [formData, setFormData] = useState({
        name: "",
        venue: "",
        environment: "indoor",
        surface: "",
        status: "Available Now"
    })
    const [selectedAmenities, setSelectedAmenities] = useState([])
    const [selectedImage, setSelectedImage] = useState("")
    const [cloudinaryPublicId, setCloudinaryPublicId] = useState("")
    const [uploading, setUploading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [errors, setErrors] = useState({})

    useEffect(() => {
        if (!isOpen) return

        const initial = court || editForm || {}
        setFormData({
            name: initial.name || "",
            venue: initial.venue || "",
            environment: initial.environment || "indoor",
            surface: initial.surface || "",
            status: initial.status || "Available Now"
        })

        setSelectedAmenities(
            Array.isArray(initial.amenities)
                ? initial.amenities
                : ["Climate Controlled", "LED Floodlights", "Racket Rentals"]
        )
        setSelectedImage(initial.image_url || initial.imageUrl || "")
        setCloudinaryPublicId(initial.image_public_id || initial.imagePublicId || "")
        setErrors({})
    }, [isOpen, court, editForm])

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

    const handleToggleAmenity = (amenity) => {
        setSelectedAmenities((prev) =>
            prev.includes(amenity)
                ? prev.filter((a) => a !== amenity)
                : [...prev, amenity]
        )
    }

    const handleFileUpload = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        try {
            setUploading(true)
            const uploaded = await uploadImage(file)
            setSelectedImage(uploaded.imageUrl || uploaded.url)
            setCloudinaryPublicId(uploaded.publicId || "")
        } catch (err) {
            console.error("Court image upload failed:", err)
            toast.error("Failed to upload court image. Please try again.")
        } finally {
            setUploading(false)
        }
    }

    const validateForm = () => {
        const errs = {}
        if (!formData.name.trim() || formData.name.trim().length < 3) {
            errs.name = "Court name must be at least 3 characters"
        }
        if (!formData.venue.trim()) {
            errs.venue = "Venue / Location is required"
        }
        if (!formData.surface.trim()) {
            errs.surface = "Court surface type is required"
        }
        setErrors(errs)
        return Object.keys(errs).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!validateForm()) return

        const courtId = activeCourt?.id
        if (!courtId) {
            toast.error("Court ID is missing.")
            return
        }

        setSubmitting(true)
        try {
            const payload = {
                name: formData.name.trim(),
                venue: formData.venue.trim(),
                environment: formData.environment,
                surface: formData.surface.trim(),
                status: formData.status,
                imageUrl: selectedImage || null,
                imagePublicId: cloudinaryPublicId || null,
                amenities: selectedAmenities
            }

            await updateCourt(courtId, payload)
            queryClient.invalidateQueries({ queryKey: ["courts"] })
            toast.success("Court updated successfully!")
            onClose()
        } catch (error) {
            console.error("Failed to update court:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to update court")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 flex flex-col"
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
                        <h2 className="text-2xl font-extrabold text-gray-900 mt-1">Update Court Details</h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Modify court information, surface, and amenities.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 text-2xl font-bold leading-none p-1 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    {/* Court Name */}
                    <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">
                            Court Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleFieldChange}
                            placeholder="e.g. Center Court Arena - Court 5"
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                        />
                        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                    </div>

                    {/* Venue */}
                    <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">
                            Venue / Club Location <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="venue"
                            value={formData.venue}
                            onChange={handleFieldChange}
                            placeholder="e.g. Downtown Sports Hub"
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                        />
                        {errors.venue && <p className="text-red-500 text-xs mt-1">{errors.venue}</p>}
                    </div>

                    {/* Environment & Status Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">
                                Environment <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="environment"
                                value={formData.environment}
                                onChange={handleFieldChange}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition cursor-pointer"
                            >
                                <option value="indoor">Indoor Climate-Controlled</option>
                                <option value="outdoor">Outdoor Panoramic</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">
                                Availability Status <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleFieldChange}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition cursor-pointer"
                            >
                                <option value="Available Now">Available Now</option>
                                <option value="Maintenance">Under Maintenance</option>
                                <option value="Reserved">Reserved</option>
                            </select>
                        </div>
                    </div>

                    {/* Surface Type */}
                    <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">
                            Court Surface <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="surface"
                            value={formData.surface}
                            onChange={handleFieldChange}
                            placeholder="e.g. WPT Panoramic Blue Turf"
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                        />
                        {errors.surface && <p className="text-red-500 text-xs mt-1">{errors.surface}</p>}
                    </div>

                    {/* Amenities Checklist */}
                    <div>
                        <label className="text-xs font-bold text-gray-700 block mb-2">
                            Included Amenities
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {AMENITIES_LIST.map((amenity) => {
                                const isSelected = selectedAmenities.includes(amenity)
                                return (
                                    <button
                                        key={amenity}
                                        type="button"
                                        onClick={() => handleToggleAmenity(amenity)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                                            isSelected
                                                ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                                                : "bg-slate-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                                        }`}
                                    >
                                        {isSelected ? "✓ " : "+ "}
                                        {amenity}
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Court Image Selection & Upload */}
                    <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">
                            Court Photo
                            {uploading && (
                                <span className="text-emerald-600 font-normal ml-2 animate-pulse">
                                    Uploading to Cloudinary...
                                </span>
                            )}
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                        />
                        {selectedImage && (
                            <div className="mt-2.5 flex items-center gap-3">
                                <div className="relative w-24 h-16 rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                                    <img
                                        src={selectedImage}
                                        alt="Court Preview"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <span className="text-xs text-gray-500">
                                    {cloudinaryPublicId ? "Cloudinary image" : "Existing court image"}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Modal Action Buttons */}
                    <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3 mt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || uploading}
                            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold shadow-md transition cursor-pointer flex items-center gap-2"
                        >
                            {submitting ? "Updating..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
