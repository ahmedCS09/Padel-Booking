import { useState } from "react"
import toast from "react-hot-toast"
import { useForm } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import { useQueryClient } from "@tanstack/react-query"
import { createCourt } from "../services/courtService"
import { uploadImage } from "../services/uploadService"
import heroCourtImg from "../assets/hero_court.jpg"

const courtSchema = yup.object({
    name: yup.string().required("Court name is required").min(3, "Name must be at least 3 characters"),
    venue: yup.string().required("Venue / Location is required"),
    environment: yup.string().oneOf(["indoor", "outdoor"], "Invalid environment").required("Environment is required"),
    surface: yup.string().required("Surface type is required"),
    status: yup.string().default("Available Now")
})

export default function CourtModal({ isOpen, onClose }) {
    const queryClient = useQueryClient()
    const [submitting, setSubmitting] = useState(false)
    const [successMessage, setSuccessMessage] = useState("")
    const [selectedAmenities, setSelectedAmenities] = useState([
        "Climate Controlled",
        "LED Floodlights",
        "Racket Rentals"
    ])
    const [selectedImage, setSelectedImage] = useState(heroCourtImg)
    const [uploading, setUploading] = useState(false);
    const [cloudinaryPublicId, setCloudinaryPublicId] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm({
        resolver: yupResolver(courtSchema),
        defaultValues: {
            name: "",
            venue: "Downtown Sports Hub",
            environment: "indoor",
            surface: "WPT Panoramic Blue Turf",
            status: "Available Now"
        }
    })

    if (!isOpen) return null

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];

        if (!file) return;

        try {
            setUploading(true);

            const uploaded = await uploadImage(file);

            setSelectedImage(uploaded.imageUrl);
            setCloudinaryPublicId(uploaded.publicId);

        } catch (err) {
            console.error(err);
        } finally {
            setUploading(false);
        }
    };

    const onSubmit = async (data) => {
        setSubmitting(true)
        setSuccessMessage("")

        const newCourtPayload = {
            ...data,
            amenities: selectedAmenities,
            imageUrl: selectedImage || null,
            imagePublicId: cloudinaryPublicId || null
        };

        try {
            const response = await createCourt(newCourtPayload);
            queryClient.invalidateQueries({ queryKey: ["courts"] })
            onClose();
            toast.success(response?.data?.message || "Court created successfully!");
        } catch (error) {
            toast.error(error?.response?.data?.message || error?.response?.data || error?.message || "Failed to create court")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 flex flex-col">

                {/* Modal Header */}
                <div className="flex justify-between items-start pb-4 border-b border-gray-100 mb-5">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                Admin Portal
                            </span>
                        </div>
                        <h2 className="text-2xl font-extrabold text-gray-900 mt-1">Add New Padel Court</h2>
                        <p className="text-xs text-gray-500 mt-0.5">List a new court arena for player reservations.</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 text-2xl font-bold leading-none p-1 rounded-lg hover:bg-gray-100 transition"
                    >
                        ✕
                    </button>
                </div>

                {successMessage ? (
                    <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-8 rounded-xl text-center flex flex-col items-center gap-3 my-auto">
                        <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xl font-bold">
                            ✓
                        </div>
                        <h3 className="font-extrabold text-lg">{successMessage}</h3>
                        <p className="text-xs text-emerald-700">The court listing has been updated.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">

                        {/* Court Name */}
                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">
                                Court Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Center Court Arena - Court 5"
                                {...register("name")}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            />
                            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                        </div>

                        {/* Venue */}
                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">
                                Venue / Club Location <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Downtown Sports Hub"
                                {...register("venue")}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            />
                            {errors.venue && <p className="text-red-500 text-xs mt-1">{errors.venue.message}</p>}
                        </div>

                        {/* Environment & Status Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-gray-700 block mb-1">
                                    Environment <span className="text-red-500">*</span>
                                </label>
                                <select
                                    {...register("environment")}
                                    className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                >
                                    <option value="indoor">Indoor Climate-Controlled</option>
                                    <option value="outdoor">Outdoor Panoramic</option>
                                </select>
                                {errors.environment && <p className="text-red-500 text-xs mt-1">{errors.environment.message}</p>}
                            </div>
                        </div>

                        {/* Surface Type */}
                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">
                                Court Surface <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. WPT Panoramic Blue Turf"
                                {...register("surface")}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            />
                            {errors.surface && <p className="text-red-500 text-xs mt-1">{errors.surface.message}</p>}
                        </div>

                        {/* Court Image Selection & Upload */}
                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">
                                Court Photo {uploading && <span className="text-emerald-600 font-normal ml-2">Uploading to Cloudinary...</span>}
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileUpload}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                            />
                            {selectedImage && (
                                <div className="mt-2.5 flex items-center gap-3">
                                    <div className="relative w-24 h-16 rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                                        <img src={selectedImage} alt="Court Preview" className="w-full h-full object-cover" />
                                    </div>
                                    <span className="text-xs text-gray-500">
                                        {cloudinaryPublicId ? "Uploaded to Cloudinary" : "Default preset selected"}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Modal Action Buttons */}
                        <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold shadow-md transition"
                            >
                                {submitting ? "Adding Court..." : "Publish Court"}
                            </button>
                        </div>

                    </form>
                )}

            </div>
        </div>
    )
}
