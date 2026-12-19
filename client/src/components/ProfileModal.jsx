import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { useDispatch } from "react-redux"
import toast from "react-hot-toast"
import { uploadImage } from "../services/uploadService"
import { updateProfile } from "../services/userService"
import { setUser } from "../store/authSlice"
import { CameraIcon, PencilIcon, ShieldCheckIcon, UsersIcon, XIcon } from "./Icons"

export default function ProfileModal({ isOpen, onClose, user }) {
    const dispatch = useDispatch()

    const [isEditing, setIsEditing] = useState(false)
    const [name, setName] = useState(user?.name || "")
    const [email, setEmail] = useState(user?.email || "")
    const [imageUrl, setImageUrl] = useState(user?.imageUrl || "")
    const [imagePublicId, setImagePublicId] = useState(user?.imagePublicId || "")
    const [uploading, setUploading] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [formError, setFormError] = useState("")

    // Sync state when user prop changes or modal opens
    useEffect(() => {
        if (user) {
            setName(user.name || "")
            setEmail(user.email || "")
            setImageUrl(user.imageUrl || "")
            setImagePublicId(user.imagePublicId || "")
        }
        setIsEditing(false)
        setFormError("")
    }, [user, isOpen])

    const handleFileChange = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        setFormError("")
        try {
            setUploading(true)
            const uploaded = await uploadImage(file)
            setImageUrl(uploaded.imageUrl || uploaded.url)
            setImagePublicId(uploaded.publicId || "")
            toast.success("Profile photo uploaded!")
        } catch (err) {
            console.error("Image upload failed:", err)
            setFormError("Failed to upload image. Please try again.")
            toast.error("Failed to upload photo")
        } finally {
            setUploading(false)
        }
    }

    const handleSave = async (e) => {
        e?.preventDefault()
        setFormError("")

        if (!name.trim()) {
            setFormError("Full name is required.")
            return
        }

        if (!email.trim() || !email.includes("@")) {
            setFormError("Please enter a valid email address.")
            return
        }

        try {
            setIsSaving(true)
            const response = await updateProfile({
                userId: user.id,
                name: name.trim(),
                email: email.trim().toLowerCase(),
                imageUrl: imageUrl || null,
                imagePublicId: imagePublicId || null,
            })

            // Update user in Redux & localStorage
            if (response?.user) {
                dispatch(setUser(response.user))
            } else {
                dispatch(setUser({ ...user, name: name.trim(), email: email.trim().toLowerCase(), imageUrl }))
            }

            toast.success("Profile updated successfully!")
            setIsEditing(false)
        } catch (err) {
            console.error("Profile update error:", err)
            const msg = err?.response?.data?.message || err?.message || "Failed to update profile."
            setFormError(msg)
            toast.error(msg)
        } finally {
            setIsSaving(false)
        }
    }

    const handleCancelEdit = () => {
        setName(user?.name || "")
        setEmail(user?.email || "")
        setImageUrl(user?.imageUrl || "")
        setImagePublicId(user?.imagePublicId || "")
        setFormError("")
        setIsEditing(false)
    }

    const getInitials = (userName) => {
        if (!userName || typeof userName !== "string") return "U"
        const parts = userName.trim().split(/\s+/)
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }

    const isAdmin = user?.role === "admin"
    const initials = getInitials(name || user?.name)

    if (!isOpen || !user) return null

    return createPortal(
        <div
            className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-sm overflow-y-auto flex justify-center items-center p-4 sm:p-6"
            onClick={onClose}
        >
            <div
                className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl flex flex-col relative my-auto max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close profile dialog"
                    className="absolute top-5 right-5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg p-1.5 transition cursor-pointer"
                >
                    <XIcon className="w-4 h-4" />
                </button>

                {/* Profile Header & Avatar */}
                <div className="flex flex-col items-center text-center mb-6">
                    <div className="relative mb-3 group">
                        {/* Avatar Image or Initials */}
                        {imageUrl ? (
                            <img
                                src={imageUrl}
                                alt={name || "User"}
                                className={`w-28 h-28 rounded-full object-cover object-center shadow-2xl transition-transform duration-300 group-hover:scale-102 ${
                                    isAdmin
                                        ? "ring-4 ring-amber-500/25 border-2 border-amber-400 shadow-amber-500/20"
                                        : "ring-4 ring-emerald-500/25 border-2 border-emerald-400 shadow-emerald-500/20"
                                }`}
                            />
                        ) : (
                            <div
                                className={`w-28 h-28 rounded-full flex items-center justify-center font-black text-3xl tracking-wider shadow-2xl transition-transform duration-300 group-hover:scale-102 ${
                                    isAdmin
                                        ? "bg-gradient-to-tr from-amber-500 to-amber-600 text-slate-950 ring-4 ring-amber-500/25 border-2 border-amber-400 shadow-amber-500/20"
                                        : "bg-gradient-to-tr from-emerald-500 to-teal-500 text-slate-950 ring-4 ring-emerald-500/25 border-2 border-emerald-400 shadow-emerald-500/20"
                                }`}
                            >
                                {initials}
                            </div>
                        )}

                        {/* Photo Upload Overlay in Edit Mode */}
                        {isEditing ? (
                            <label className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs rounded-full flex flex-col items-center justify-center cursor-pointer opacity-90 hover:opacity-100 transition-all border-2 border-dashed border-emerald-400 shadow-inner">
                                {uploading ? (
                                    <div className="flex flex-col items-center gap-1">
                                        <svg className="animate-spin h-6 w-6 text-emerald-400" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span className="text-[10px] text-emerald-300 font-bold">Uploading</span>
                                    </div>
                                ) : (
                                    <>
                                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center mb-0.5">
                                            <CameraIcon className="w-4 h-4" />
                                        </div>
                                        <span className="text-[11px] text-white font-black tracking-wide">
                                            {imageUrl ? "Change" : "Upload"}
                                        </span>
                                    </>
                                )}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    disabled={uploading}
                                    className="hidden"
                                />
                            </label>
                        ) : (
                            /* Verified Check Badge in View Mode */
                            <span
                                className="absolute bottom-0 right-1 w-7 h-7 rounded-full bg-emerald-500 border-3 border-slate-900 text-white flex items-center justify-center text-xs font-bold shadow-lg"
                                title="Verified Account"
                            >
                                ✓
                            </span>
                        )}
                    </div>

                    {/* Remove Photo action (edit mode only) */}
                    {isEditing && imageUrl && (
                        <button
                            type="button"
                            onClick={() => {
                                setImageUrl("")
                                setImagePublicId("")
                            }}
                            className="text-[11px] text-rose-400 hover:text-rose-300 hover:underline mb-2 transition cursor-pointer font-semibold"
                        >
                            Remove current photo
                        </button>
                    )}

                    {!isEditing ? (
                        <>
                            <h2 className="text-xl font-black text-white tracking-tight">
                                {user.name || "Padel Player"}
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                {user.email}
                            </p>
                            <div className="mt-2.5">
                                {isAdmin ? (
                                    <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-semibold px-3 py-1 rounded-full">
                                        <ShieldCheckIcon className="w-3.5 h-3.5" />
                                        <span>Venue Administrator</span>
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-3 py-1 rounded-full">
                                        <UsersIcon className="w-3.5 h-3.5" />
                                        <span>Club Player</span>
                                    </span>
                                )}
                            </div>
                        </>
                    ) : (
                        <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                            Edit Profile Details
                        </p>
                    )}
                </div>

                {/* Body: View vs Edit Mode */}
                {!isEditing ? (
                    /* VIEW MODE */
                    <div className="space-y-6">
                        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-400 font-semibold">Account ID</span>
                                <span className="font-mono font-bold text-slate-200">#{user.id || "N/A"}</span>
                            </div>
                            <div className="flex items-center justify-between text-xs border-t border-slate-700/60 pt-3">
                                <span className="text-slate-400 font-semibold">Membership Status</span>
                                <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    Active Member
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs border-t border-slate-700/60 pt-3">
                                <span className="text-slate-400 font-semibold">Primary Venue</span>
                                <span className="text-slate-200 font-bold">Downtown Sports Hub</span>
                            </div>
                        </div>

                        {/* View Mode Actions */}
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-bold transition cursor-pointer"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsEditing(true)}
                                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                            >
                                <PencilIcon className="w-3.5 h-3.5" />
                                <span>Edit Profile</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    /* EDIT MODE */
                    <form onSubmit={handleSave} className="space-y-4">
                        {/* Name Input */}
                        <div>
                            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                                Full Name
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value)
                                    if (formError) setFormError("")
                                }}
                                placeholder="Your full name"
                                className="w-full bg-slate-800 border border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition"
                            />
                        </div>

                        {/* Email Input */}
                        <div>
                            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value)
                                    if (formError) setFormError("")
                                }}
                                placeholder="name@domain.com"
                                className="w-full bg-slate-800 border border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition"
                            />
                        </div>

                        {/* Photo Upload Hint */}
                        <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60 flex items-center justify-between text-xs">
                            <span className="text-slate-400">Profile Photo</span>
                            <label className="text-emerald-400 hover:text-emerald-300 font-bold cursor-pointer transition">
                                {uploading ? "Uploading..." : imageUrl ? "Replace Photo" : "Upload Photo"}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    disabled={uploading}
                                    className="hidden"
                                />
                            </label>
                        </div>

                        {formError && (
                            <p className="text-xs font-semibold text-rose-400 flex items-center gap-1">
                                <span>⚠</span> {formError}
                            </p>
                        )}

                        {/* Edit Mode Actions */}
                        <div className="flex items-center gap-3 pt-3 border-t border-slate-800">
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                disabled={isSaving || uploading}
                                className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSaving || uploading}
                                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSaving ? (
                                    <>
                                        <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <span>Save Changes</span>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>,
        document.body
    )
}
