import { useState, useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import CheckoutModal from "./CheckoutModal"
import { ClockIcon, XIcon } from "./Icons"
import { getCourtPackageHourlyRate } from "../utils/courtPricing"
import { useQuery } from "@tanstack/react-query"
import { getBookingsByCourtId } from "../services/courtService"
import { socket } from "../socket"

const SLOT_PACKAGES = [
    { label: "Morning", time: "7:00 AM - 12:00 PM", price: "2,500 PKR" },
    { label: "Afternoon", time: "12:00 PM - 4:00 PM", price: "1,500 PKR" },
    { label: "Evening", time: "4:00 PM - 7:00 PM", price: "2,500 PKR" },
    { label: "Night", time: "7:00 PM - 2:00 AM", price: "3,500 PKR" },
    { label: "Late Night", time: "2:00 AM - 7:00 AM", price: "3,000 PKR" },
    { label: "Friday / Saturday Night", time: "7:00 PM - 7:00 AM", price: "4,500 PKR" },
    { label: "Sunday Night Special", time: "7:00 PM - 2:00 AM", price: "4,500 PKR", fullWidth: true },
]

const SLOT_GROUPS = {
    Morning: [
        "7:00 AM - 8:00 AM",
        "8:00 AM - 9:00 AM",
        "9:00 AM - 10:00 AM",
        "10:00 AM - 11:00 AM",
        "11:00 AM - 12:00 PM",
    ],
    Afternoon: [
        "12:00 PM - 1:00 PM",
        "1:00 PM - 2:00 PM",
        "2:00 PM - 3:00 PM",
        "3:00 PM - 4:00 PM",
    ],
    Evening: [
        "4:00 PM - 5:00 PM",
        "5:00 PM - 6:00 PM",
        "6:00 PM - 7:00 PM",
    ],
    Night: [
        "7:00 PM - 8:00 PM",
        "8:00 PM - 9:00 PM",
        "9:00 PM - 10:00 PM",
        "10:00 PM - 11:00 PM",
        "11:00 PM - 12:00 AM",
        "12:00 AM - 1:00 AM",
        "1:00 AM - 2:00 AM",
    ],
    "Late Night": [
        "2:00 AM - 3:00 AM",
        "3:00 AM - 4:00 AM",
        "4:00 AM - 5:00 AM",
        "5:00 AM - 6:00 AM",
        "6:00 AM - 7:00 AM",
    ],
}

const ALL_SLOTS = Object.values(SLOT_GROUPS).flat()

const toDateOnly = (value) => {
    if (!value) return ""
    return String(value).trim().slice(0, 10)
}

const toMinutes = (time12h) => {
    const match = String(time12h || "")
        .trim()
        .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
    if (!match) return null

    let hours = Number(match[1])
    const minutes = Number(match[2])
    const period = match[3].toUpperCase()

    if (period === "AM" && hours === 12) hours = 0
    if (period === "PM" && hours !== 12) hours += 12

    return hours * 60 + minutes
}

// Parses "7:00 AM - 9:00 AM" or "7:00 AM - 9:00 AM, 10:00 AM - 11:00 AM"
const parseSlotIntervals = (timeSlotValue) => {
    if (!timeSlotValue) return []
    const text = Array.isArray(timeSlotValue) ? timeSlotValue.join(",") : String(timeSlotValue)

    return text.split(",").reduce((intervals, chunk) => {
        const [startStr, endStr] = chunk.trim().split(/\s*-\s*/)
        const start = toMinutes(startStr)
        let end = toMinutes(endStr)

        if (start === null || end === null) return intervals
        if (end <= start) end += 24 * 60 // crosses midnight (e.g., 11:00 PM - 2:00 AM)

        intervals.push({ start, end })
        return intervals
    }, [])
}

const intervalsOverlap = (a, b) => a.start < b.end && b.start < a.end

// Precompute 1-hour intervals for ALL_SLOTS once
const SLOT_INTERVAL_MAP = new Map(
    ALL_SLOTS.map((slot) => [slot, parseSlotIntervals(slot)[0] || null])
)

const formatSelectedSlots = (slots) => {
    if (!slots?.length) return ""

    const ordered = [...slots].sort((a, b) => ALL_SLOTS.indexOf(a) - ALL_SLOTS.indexOf(b))

    return ordered
        .reduce((ranges, slot) => {
            const idx = ALL_SLOTS.indexOf(slot)
            const [start, end] = slot.split(" - ")
            const prev = ranges[ranges.length - 1]

            if (prev && prev.lastIdx + 1 === idx) {
                prev.end = end
                prev.lastIdx = idx
            } else {
                ranges.push({ start, end, lastIdx: idx })
            }

            return ranges
        }, [])
        .map(({ start, end }) => `${start} - ${end}`)
        .join(", ")
}

const courtBookingSchema = yup.object({
    date: yup.string().required("Date is required"),
    timeSlot: yup.string().required("Please select at least one time slot"),
    duration: yup.string().required("Duration is required"),
    matchType: yup.string().required("Match type is required"),
    gender: yup.string().required("Gender is required"),
    ageRange: yup.string().required("Age range is required"),
    playerLimit: yup
        .number()
        .typeError("Player limit must be a number")
        .min(2, "Player limit must be at least 2")
        .max(6, "Player limit must be at most 6")
        .required("Player limit is required"),
    timePeriod: yup.string().required("Time period is required"),
})

export default function CourtBookingModal({ isOpen, onClose, court }) {
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false)
    const [formData, setFormData] = useState(null)

    // Age range slider states
    const [minAge, setMinAge] = useState(18)
    const [maxAge, setMaxAge] = useState(45)
    const [selectedPeriod, setSelectedPeriod] = useState("Morning")
    const [selectedSlots, setSelectedSlots] = useState([])

    const todayStr = new Date().toISOString().split("T")[0]

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors }
    } = useForm({
        resolver: yupResolver(courtBookingSchema),
        defaultValues: {
            date: todayStr,
            timeSlot: "",
            duration: "60",
            matchType: "Public",
            gender: "Male",
            ageRange: "18 - 45 yrs",
            playerLimit: 4,
            timePeriod: "Morning",
        }
    })

    const courtId = court?.id ?? court?.court_id

    // Fetch bookings by court ID
    const {
        data: bookingsByCourt,
        refetch: bookingsByCourtRefetch,
    } = useQuery({
        queryKey: ["bookingsByCourt", courtId],
        queryFn: () => getBookingsByCourtId(courtId),
        enabled: Boolean(isOpen && courtId),
        refetchOnMount: "always",
    })

    const selectedDate = watch("date")

    // Expand merged/multi-slot DB ranges into matching 1-hour slots in ALL_SLOTS
    const bookedTimeSlots = useMemo(() => {
        if (!Array.isArray(bookingsByCourt) || !bookingsByCourt.length) return []

        const targetDate = toDateOnly(selectedDate)
        const activeIntervals = bookingsByCourt
            .filter((booking) => {
                if (!booking) return false
                const sameDate = toDateOnly(booking.date) === targetDate
                const status = String(booking.status ?? "").toLowerCase()
                const isInactive = ["cancelled", "canceled", "rejected", "outdated"].includes(status)
                return sameDate && !isInactive
            })
            .flatMap((booking) =>
                parseSlotIntervals(booking.time_slot)
            )

        if (!activeIntervals.length) return []

        return ALL_SLOTS.filter((slot) => {
            const slotInterval = SLOT_INTERVAL_MAP.get(slot)
            if (!slotInterval) return false
            return activeIntervals.some((bookedInterval) =>
                intervalsOverlap(slotInterval, bookedInterval)
            )
        })
    }, [bookingsByCourt, selectedDate])

    const selectedTimeSlot = watch("timeSlot")
    const activeHourlyRate = getCourtPackageHourlyRate(selectedPeriod, selectedDate)
    const activeTotalEstimate = activeHourlyRate * selectedSlots.length

    const syncSlots = (nextSlots) => {
        const ordered = [...nextSlots].sort((a, b) => ALL_SLOTS.indexOf(a) - ALL_SLOTS.indexOf(b))
        setSelectedSlots(ordered)
        setValue("timeSlot", formatSelectedSlots(ordered), { shouldValidate: true })
        setValue("duration", ordered.length > 0 ? String(ordered.length * 60) : "60", { shouldValidate: true })
    }

    const handlePeriodClick = (period) => {
        setSelectedPeriod(period)
        syncSlots([])
        setValue("timePeriod", period)
    }

    const handleSlotClick = (slot) => {
        if (bookedTimeSlots.includes(slot)) return
        const exists = selectedSlots.includes(slot)
        const nextSlots = exists
            ? selectedSlots.filter((s) => s !== slot)
            : [...selectedSlots, slot]
        syncSlots(nextSlots)
    }

    // Remove any selected slot that just became booked or belongs to another date
    useEffect(() => {
        if (!selectedSlots.length) return
        const filtered = selectedSlots.filter((slot) => !bookedTimeSlots.includes(slot))
        if (filtered.length !== selectedSlots.length) {
            syncSlots(filtered)
        }
    }, [bookedTimeSlots, selectedSlots]) // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!isOpen || !courtId) return

        const handleBookingsUpdated = (payload) => {
            const updatedCourtId = payload?.court_id ?? payload?.courtId ?? payload?.id
            if (!updatedCourtId || String(updatedCourtId) === String(courtId)) {
                bookingsByCourtRefetch()
            }
        }

        socket.on("bookings-updated", handleBookingsUpdated)
        return () => {
            socket.off("bookings-updated", handleBookingsUpdated)
        }
    }, [isOpen, courtId, bookingsByCourtRefetch])

    useEffect(() => {
        setValue("ageRange", `${minAge} - ${maxAge} yrs`, { shouldValidate: true })
    }, [minAge, maxAge, setValue])

    const handleMinAgeChange = (e) => {
        const val = Math.min(Number(e.target.value), maxAge - 2)
        setMinAge(val)
    }

    const handleMaxAgeChange = (e) => {
        const val = Math.max(Number(e.target.value), minAge + 2)
        setMaxAge(val)
    }

    const handleNext = (data) => {
        setFormData(data)
        setCheckoutModalOpen(true)
    }

    if (!isOpen) return null

    if (checkoutModalOpen) {
        return (
            <CheckoutModal
                isOpen={true}
                onClose={() => {
                    setCheckoutModalOpen(false)
                    onClose()
                }}
                court={court}
                bookingData={formData}
            />
        )
    }

    return (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl border border-stone-200 flex flex-col">

                {/* Modal Header */}
                <div className="flex justify-between items-start pb-4 border-b border-stone-200 mb-5">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider">
                                Book Court
                            </span>
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">Book a Court</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {court?.name ? `Reserve ${court.name}` : "Reserve a court for your next match."}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close booking modal"
                        className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-stone-100 transition cursor-pointer"
                    >
                        <XIcon className="w-4 h-4" />
                    </button>
                </div>

                {/* Slot-wise Packages */}
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 mb-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-1.5 text-slate-900">
                            <ClockIcon className="w-4 h-4 text-emerald-700" />
                            <h3 className="text-xs font-bold uppercase tracking-wider">
                                Slot-wise Packages
                            </h3>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500">
                            Per hour rate
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SLOT_PACKAGES.map((pkg) => (
                            <div
                                key={pkg.label}
                                className={`bg-white border border-stone-200/90 rounded-lg px-3 py-2 flex items-center justify-between gap-2 ${pkg.fullWidth ? "sm:col-span-2" : ""
                                    }`}
                            >
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-slate-900 truncate">
                                        {pkg.label}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">
                                        {pkg.time}
                                    </p>
                                </div>
                                <span className="shrink-0 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-md tabular-nums">
                                    {pkg.price}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Booking Form */}
                <form onSubmit={handleSubmit(handleNext)} className="flex flex-col gap-5">

                    {/* Date & Time Slot */}
                    <div className="flex flex-col gap-4">
                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">Date</label>
                            <input
                                type="date"
                                min={todayStr}
                                {...register("date")}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            />
                            {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
                        </div>

                        <div className="space-y-3">
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-bold text-gray-700">Time Period</label>
                                    <span className="text-[11px] text-gray-500">Select 1 or more 1-hr slots</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {Object.keys(SLOT_GROUPS).map((period) => {
                                        const active = selectedPeriod === period
                                        const countInPeriod = (SLOT_GROUPS[period] || []).filter((s) =>
                                            selectedSlots.includes(s)
                                        ).length
                                        return (
                                            <button
                                                key={period}
                                                type="button"
                                                onClick={() => handlePeriodClick(period)}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${active
                                                        ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                                                        : "bg-slate-50 text-gray-700 border-gray-300 hover:bg-slate-100"
                                                    }`}
                                            >
                                                <span>{period}</span>
                                                {countInPeriod > 0 && (
                                                    <span
                                                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${active
                                                                ? "bg-white/20 text-white"
                                                                : "bg-emerald-100 text-emerald-800"
                                                            }`}
                                                    >
                                                        {countInPeriod}
                                                    </span>
                                                )}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                                    <label className="text-xs font-bold text-slate-800">
                                        Available Slots ({selectedPeriod})
                                    </label>
                                    {selectedSlots.length > 0 ? (
                                        <span className="text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full tabular-nums">
                                            {selectedSlots.length} {selectedSlots.length === 1 ? "hr" : "hrs"} ({selectedSlots.length * 60} mins) • PKR {activeTotalEstimate.toLocaleString()}
                                        </span>
                                    ) : (
                                        <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                                            PKR {activeHourlyRate.toLocaleString()} / hr
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {(SLOT_GROUPS[selectedPeriod] || []).map((slot) => {
                                        const isBooked = bookedTimeSlots.includes(slot)
                                        const isPicked = selectedSlots.includes(slot)
                                        return (
                                            <button
                                                key={slot}
                                                type="button"
                                                disabled={isBooked}
                                                onClick={() => handleSlotClick(slot)}
                                                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border text-center transition ${isBooked
                                                        ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through"
                                                        : isPicked
                                                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm cursor-pointer"
                                                            : "bg-white text-gray-700 border-gray-200 hover:border-emerald-400 hover:bg-emerald-50/40 cursor-pointer"
                                                    }`}
                                            >
                                                {slot}
                                            </button>
                                        )
                                    })}
                                </div>

                                {selectedSlots.length > 0 && (
                                    <div className="mt-3 pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-xs text-gray-700">
                                            <span className="font-bold">Selected:</span> {selectedTimeSlot}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => syncSlots([])}
                                            className="text-[11px] font-semibold text-gray-500 hover:text-rose-600 transition cursor-pointer"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                )}

                                <input type="hidden" {...register("timeSlot")} />
                                <input type="hidden" {...register("duration")} />
                                <input type="hidden" {...register("timePeriod")} />
                                {errors.timeSlot && <p className="text-red-500 text-xs mt-1.5">{errors.timeSlot.message}</p>}
                            </div>
                        </div>
                    </div>
                    {/* Age Range Bar (Expand and Compress) */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-gray-200 flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                            <label className="text-xs font-bold text-gray-700">Age Range</label>
                            <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                                {minAge} - {maxAge} years
                            </span>
                        </div>

                        {/* Visual Range Track Indicator */}
                        <div className="relative h-2 bg-slate-200 rounded-lg mt-1 overflow-hidden">
                            <div
                                className="absolute h-full bg-emerald-600 rounded-lg"
                                style={{
                                    left: `${((minAge - 10) / (70 - 10)) * 100}%`,
                                    width: `${((maxAge - minAge) / (70 - 10)) * 100}%`
                                }}
                            />
                        </div>

                        {/* Dual Sliders to Expand and Compress */}
                        <div className="grid grid-cols-2 gap-3 mt-1">
                            <div>
                                <span className="text-[10px] text-gray-500 font-semibold block mb-0.5">Min Age: {minAge} yrs</span>
                                <input
                                    type="range"
                                    min="10"
                                    max="65"
                                    step="1"
                                    value={minAge}
                                    onChange={handleMinAgeChange}
                                    className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                                />
                            </div>
                            <div>
                                <span className="text-[10px] text-gray-500 font-semibold block mb-0.5">Max Age: {maxAge} yrs</span>
                                <input
                                    type="range"
                                    min="15"
                                    max="70"
                                    step="1"
                                    value={maxAge}
                                    onChange={handleMaxAgeChange}
                                    className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                                />
                            </div>
                        </div>

                        <input type="hidden" {...register("ageRange")} />
                        {errors.ageRange && <p className="text-red-500 text-xs mt-1">{errors.ageRange.message}</p>}
                    </div>

                    {/* Match Type Dropdown & Gender Dropdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">Match Type</label>
                            <select
                                {...register("matchType")}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            >
                                <option value="Public">Public</option>
                                <option value="Private">Private</option>
                            </select>
                            {errors.matchType && <p className="text-red-500 text-xs mt-1">{errors.matchType.message}</p>}
                        </div>

                        <div>
                            <label className="text-xs font-bold text-gray-700 block mb-1">Gender</label>
                            <select
                                {...register("gender")}
                                className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            >
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Mixed">Mixed</option>
                            </select>
                            {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender.message}</p>}
                        </div>
                    </div>

                    {/* No of Players */}
                    <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">No of Players (2 to 6)</label>
                        <input
                            type="number"
                            min="2"
                            max="6"
                            placeholder="4"
                            {...register("playerLimit")}
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                        {errors.playerLimit && <p className="text-red-500 text-xs mt-1">{errors.playerLimit.message}</p>}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 mt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-md transition"
                        >
                            Continue
                        </button>
                    </div>

                </form>

            </div>
        </div>
    )
}