import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import toast from "react-hot-toast"
import { useQueryClient } from "@tanstack/react-query"
import { createTournament, updateTournament } from "../services/tournamentService"
import { uploadImage } from "../services/uploadService"
import MapModal from "./MapModal"
import { CameraIcon, MapPinIcon, PencilIcon, TrophyIcon, XIcon } from "./Icons"

const DEFAULT_COORDS = [24.8607, 67.0011]

const tournamentSchema = yup.object().shape({
    title: yup.string().trim().min(3, "Title must be at least 3 characters").required("Tournament title is required"),
    description: yup.string().trim().required("Tournament description is required"),
    startDate: yup.string().required("Start date is required"),
    endDate: yup
        .string()
        .required("End date is required")
        .test("is-after-start", "End date must be on or after start date", function (endDate) {
            const { startDate } = this.parent
            if (!startDate || !endDate) return true
            return new Date(endDate) >= new Date(startDate)
        }),
    category: yup.string().default("knockout"),
    level: yup.string().default("open"),
    venue: yup.string().trim().required("Please select a venue on the map"),
    prize: yup.string().trim().default("PKR 100,000 Cash Pool"),
    entryFee: yup.string().trim().default("PKR 5,000 / team"),
    maxTeams: yup
        .number()
        .typeError("Max teams must be a number")
        .integer("Max teams must be a whole number")
        .min(2, "Minimum 2 teams")
        .max(128, "Maximum 128 teams")
        .default(16),
    status: yup.string().default("Registration Open"),
})

const formatDateInput = (dateVal) => {
    if (!dateVal) return ""
    const d = new Date(dateVal)
    if (isNaN(d.getTime())) return ""
    return d.toISOString().split("T")[0]
}

const DEFAULT_VALUES = {
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    category: "knockout",
    level: "open",
    venue: "",
    prize: "PKR 100,000 Cash Pool",
    entryFee: "PKR 5,000 / team",
    maxTeams: 16,
    status: "Registration Open",
}

export default function TournamentModal({ isOpen, onClose, tournament = null }) {
    const queryClient = useQueryClient()
    const isEditMode = Boolean(tournament?.id)

    const [imageUrl, setImageUrl] = useState("")
    const [imagePublicId, setImagePublicId] = useState("")
    const [uploading, setUploading] = useState(false)
    const [formError, setFormError] = useState("")
    const [venueCoords, setVenueCoords] = useState(DEFAULT_COORDS)
    const [hasPickedCoords, setHasPickedCoords] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [searchTrigger, setSearchTrigger] = useState(0)

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors, isSubmitting }
    } = useForm({
        resolver: yupResolver(tournamentSchema),
        defaultValues: DEFAULT_VALUES
    })

    const selectedVenue = watch("venue")

    // Sync form state whenever modal opens or target tournament changes
    useEffect(() => {
        if (!isOpen) return

        if (tournament?.id) {
            const hasSavedCoords =
                tournament.latitude != null &&
                tournament.longitude != null &&
                !Number.isNaN(Number(tournament.latitude)) &&
                !Number.isNaN(Number(tournament.longitude))

            reset({
                title: tournament.title || tournament.name || "",
                description: tournament.description || "",
                startDate: formatDateInput(tournament.start_date || tournament.startDate),
                endDate: formatDateInput(tournament.end_date || tournament.endDate),
                category: tournament.category || "knockout",
                level: tournament.level || "open",
                venue: tournament.venue || "",
                prize: tournament.prize || "PKR 100,000 Cash Pool",
                entryFee: tournament.entry_fee || tournament.entryFee || "PKR 5,000 / team",
                maxTeams: tournament.max_teams || tournament.maxTeams || 16,
                status: tournament.status || "Registration Open",
            })
            setImageUrl(tournament.image_url || tournament.imageUrl || "")
            setImagePublicId(tournament.image_public_id || tournament.imagePublicId || "")
            setVenueCoords(
                hasSavedCoords
                    ? [Number(tournament.latitude), Number(tournament.longitude)]
                    : DEFAULT_COORDS
            )
            setHasPickedCoords(hasSavedCoords)
        } else {
            reset(DEFAULT_VALUES)
            setImageUrl("")
            setImagePublicId("")
            setVenueCoords(DEFAULT_COORDS)
            setHasPickedCoords(false)
        }
        setSearchQuery("")
        setSearchTrigger(0)
        setFormError("")
    }, [isOpen, tournament, reset])

    if (!isOpen) return null

    const handleFileChange = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        setFormError("")
        try {
            setUploading(true)
            const uploaded = await uploadImage(file)
            setImageUrl(uploaded.imageUrl || uploaded.url)
            setImagePublicId(uploaded.publicId || "")
            toast.success("Tournament banner uploaded!")
        } catch (err) {
            console.error("Banner upload failed:", err)
            setFormError("Failed to upload image. Please try again.")
            toast.error("Failed to upload banner photo")
        } finally {
            setUploading(false)
        }
    }

    const handleSelectVenue = ({ venue, lat, lng }) => {
        setValue("venue", venue, { shouldValidate: true, shouldDirty: true })
        setVenueCoords([lat, lng])
        setHasPickedCoords(true)
    }

    const onSubmit = async (data) => {
        setFormError("")
        const payload = {
            title: data.title,
            description: data.description,
            imageUrl: imageUrl || null,
            imagePublicId: imagePublicId || null,
            startDate: new Date(data.startDate).toISOString(),
            endDate: new Date(data.endDate).toISOString(),
            category: data.category,
            level: data.level,
            venue: data.venue,
            latitude: hasPickedCoords ? venueCoords[0] : null,
            longitude: hasPickedCoords ? venueCoords[1] : null,
            prize: data.prize,
            entryFee: data.entryFee,
            maxTeams: Number(data.maxTeams) || 16,
            ...(isEditMode ? { status: data.status } : {}),
        }

        try {
            if (isEditMode) {
                await updateTournament(tournament.id, payload)
                toast.success("Tournament updated successfully!")
            } else {
                await createTournament(payload)
                toast.success("Tournament created successfully!")
            }

            queryClient.invalidateQueries({ queryKey: ["tournaments"] })
            reset(DEFAULT_VALUES)
            setImageUrl("")
            setImagePublicId("")
            onClose()
        } catch (error) {
            console.error(`Failed to ${isEditMode ? "update" : "create"} tournament:`, error)
            const msg = error?.response?.data?.message || `Failed to ${isEditMode ? "update" : "create"} tournament`
            setFormError(msg)
            toast.error(msg)
        }
    }

    const handleModalClose = () => {
        setFormError("")
        reset(DEFAULT_VALUES)
        setImageUrl("")
        setImagePublicId("")
        onClose()
    }

    return (
        <div
            className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex justify-center items-center p-4 animate-fadeIn"
            onClick={handleModalClose}
        >
            <div
                className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl shadow-emerald-950/30 flex flex-col relative max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={handleModalClose}
                    className="absolute top-5 right-5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg p-1.5 transition cursor-pointer"
                    aria-label="Close modal"
                >
                    <XIcon className="w-4 h-4" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                        {isEditMode ? <PencilIcon className="w-5 h-5" /> : <TrophyIcon className="w-5 h-5" />}
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">
                            {isEditMode ? "Update Tournament" : "Create Tournament"}
                        </h2>
                        <p className="text-xs text-slate-400">
                            {isEditMode
                                ? "Modify tournament details, venue pin, schedule, or status"
                                : "Fill in event details and select the venue on the map"}
                        </p>
                    </div>
                </div>

                {/* Error Banner */}
                {formError && (
                    <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-2.5 rounded-xl">
                        {formError}
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Banner Image Upload */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                            Tournament Banner (Optional)
                        </label>
                        {imageUrl ? (
                            <div className="relative rounded-2xl overflow-hidden border border-emerald-500/30 group max-h-44">
                                <img src={imageUrl} alt="Banner preview" className="w-full h-40 object-cover" />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                                    <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                                        Change
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            disabled={uploading}
                                            className="hidden"
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setImageUrl("")
                                            setImagePublicId("")
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <label className="cursor-pointer border border-dashed border-slate-700 hover:border-emerald-500/60 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 bg-slate-800/40 hover:bg-slate-800/70 transition">
                                <CameraIcon className="w-6 h-6 text-slate-400" />
                                <span className="text-xs font-medium text-slate-300">
                                    {uploading ? "Uploading banner..." : "Click to upload banner photo"}
                                </span>
                                <span className="text-[11px] text-slate-500">PNG, JPG, or WEBP up to 5MB</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    disabled={uploading}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>

                    {/* Title */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                            Tournament Title *
                        </label>
                        <input
                            {...register("title")}
                            type="text"
                            placeholder="e.g. Pulse Winter Open 2026"
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title.message}</p>}
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                            Description *
                        </label>
                        <textarea
                            {...register("description")}
                            rows={3}
                            placeholder="Describe tournament format, rules, and schedule..."
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                        />
                        {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description.message}</p>}
                    </div>

                    {/* Dates Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Start Date *
                            </label>
                            <input
                                {...register("startDate")}
                                type="date"
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            {errors.startDate && <p className="text-red-400 text-xs mt-1">{errors.startDate.message}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                End Date *
                            </label>
                            <input
                                {...register("endDate")}
                                type="date"
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            {errors.endDate && <p className="text-red-400 text-xs mt-1">{errors.endDate.message}</p>}
                        </div>
                    </div>

                    {/* Category & Level */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Category
                            </label>
                            <select
                                {...register("category")}
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="knockout">Knockout Opens</option>
                                <option value="mixed">Mixed Doubles</option>
                                <option value="amateur">Amateur Series</option>
                                <option value="league">Seasonal Leagues</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Skill Level
                            </label>
                            <select
                                {...register("level")}
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="open">Open (All Ratings)</option>
                                <option value="beginner">Beginner (1.0 - 2.5)</option>
                                <option value="intermediate">Intermediate (3.0 - 4.0)</option>
                                <option value="advanced">Advanced / Pro (4.5+)</option>
                            </select>
                        </div>
                    </div>

                    {/* Venue Map Picker (Leaflet) */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                            Venue Location (Select on Map) *
                        </label>
                        <div className="bg-slate-800/40 border border-slate-700/80 rounded-2xl p-3 space-y-2.5">
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault()
                                            setSearchTrigger((n) => n + 1)
                                        }
                                    }}
                                    placeholder="Search location in Karachi (e.g. Clifton, DHA Phase 6)..."
                                    className="flex-1 rounded-xl bg-slate-900/90 border border-slate-700/70 px-3.5 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => setSearchTrigger((n) => n + 1)}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                                >
                                    Locate
                                </button>
                            </div>
                            <MapModal
                                initialCoords={venueCoords}
                                onSelectVenue={handleSelectVenue}
                                searchQuery={searchQuery}
                                searchTrigger={searchTrigger}
                            />
                            <div className="flex items-start gap-2 bg-slate-900/80 border border-slate-700/70 rounded-xl px-3 py-2 text-xs">
                                <MapPinIcon className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                                <span className={selectedVenue ? "text-slate-100 font-medium" : "text-slate-500 italic"}>
                                    {selectedVenue || "No venue selected yet — click the map or drag the pin"}
                                </span>
                            </div>
                        </div>
                        {errors.venue && <p className="text-red-400 text-xs mt-1">{errors.venue.message}</p>}
                    </div>

                    {/* Prize, Entry Fee & Max Teams */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Prize Pool
                            </label>
                            <input
                                {...register("prize")}
                                type="text"
                                placeholder="PKR 100,000 Cash Pool"
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Entry Fee
                            </label>
                            <input
                                {...register("entryFee")}
                                type="text"
                                placeholder="PKR 5,000 / team"
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Max Teams
                            </label>
                            <input
                                {...register("maxTeams")}
                                type="number"
                                min={2}
                                max={128}
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            {errors.maxTeams && <p className="text-red-400 text-xs mt-1">{errors.maxTeams.message}</p>}
                        </div>
                    </div>

                    {/* Status (Edit mode) */}
                    {isEditMode && (
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                Tournament Status
                            </label>
                            <select
                                {...register("status")}
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="Registration Open">Registration Open</option>
                                <option value="Upcoming">Upcoming</option>
                                <option value="Ongoing">Ongoing</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                            </select>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-3">
                        <button
                            type="button"
                            onClick={handleModalClose}
                            className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 text-sm font-semibold transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || uploading}
                            className="px-6 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>{isEditMode ? "Saving..." : "Creating..."}</span>
                                </>
                            ) : (
                                <span>{isEditMode ? "Save Changes" : "Create Tournament"}</span>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
