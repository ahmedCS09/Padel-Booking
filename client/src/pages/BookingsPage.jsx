import { useState, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { useSelector } from "react-redux"
import { Helmet } from "react-helmet-async"
import { Link } from "react-router"
import Header from "../components/Header"
import Footer from "../components/Footer"
import TiltCard3D from "../components/TiltCard3D"
import CancelModal from "../components/CancelModal"
import { getAllBookings, getMyBookings } from "../services/courtService"
import favIcon from "../assets/bookingsFavIcon.png"
import heroCourtImg from "../assets/hero_court.jpg"
import { CalendarIcon, CheckCircleIcon, ClockIcon, CreditCardIcon, MapPinIcon, XIcon } from "../components/Icons"

export default function BookingsPage() {
    const user = useSelector((state) => state.auth.user)

    const [statusFilter, setStatusFilter] = useState("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [cancellingId, setCancellingId] = useState(null)
    const [cancelModal, setCancelModal] = useState(false)

    const {
        data: rawBookings,
        isLoading: bookingsLoading,
        isError: bookingsError
    } = useQuery({
        queryKey: ["bookings", user?.id, user?.role],
        queryFn: () => (user?.role === "admin" ? getAllBookings() : getMyBookings(user?.id)),
        enabled: Boolean(user?.id),
    })

    const bookings = Array.isArray(rawBookings) ? rawBookings : (rawBookings?.data || [])

    const handleCancel = (bookingId) => {
        setCancellingId(bookingId)
        setCancelModal(true)
    }

    // Parse start time ("18:00" or "7:00 AM - 8:00 AM") into minutes since midnight
    const parseStartMinutes = (timeSlotStr) => {
        if (!timeSlotStr) return null
        const startPart = String(timeSlotStr).split("-")[0].trim()
        const match = startPart.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i)
        if (!match) return null

        let hours = Number(match[1])
        const mins = Number(match[2])
        const meridiem = match[3]?.toUpperCase()

        if (meridiem === "PM" && hours < 12) hours += 12
        if (meridiem === "AM" && hours === 12) hours = 0

        return hours * 60 + mins
    }

    // Helper to determine if a booking is in the future or past
    const isBookingUpcoming = (b) => {
        if (!b?.date) return true
        const dateStr = String(b.date).slice(0, 10)
        const now = new Date()
        const todayStr = now.toISOString().slice(0, 10)

        if (dateStr > todayStr) return true
        if (dateStr < todayStr) return false

        // On the same day, compare parsed minutes from time_slot
        const startMins = parseStartMinutes(b.time_slot)
        if (startMins !== null) {
            const currentMins = now.getHours() * 60 + now.getMinutes()
            return startMins >= currentMins
        }
        return true
    }

    const filteredBookings = useMemo(() => {
        return bookings.filter((b) => {
            const currentStatus = (b.status || "confirmed").toLowerCase()
            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "confirmed" && currentStatus === "confirmed") ||
                (statusFilter === "cancelled" && currentStatus === "cancelled")

            const q = searchQuery.trim().toLowerCase()
            const matchesSearch =
                !q ||
                (b.court_name || "").toLowerCase().includes(q) ||
                (b.court_venue || b.venue || "").toLowerCase().includes(q) ||
                (b.match_type || "").toLowerCase().includes(q) ||
                (b.date || "").toLowerCase().includes(q) ||
                (b.user_name || "").toLowerCase().includes(q) ||
                (b.user_email || "").toLowerCase().includes(q)

            return matchesStatus && matchesSearch
        })
    }, [bookings, statusFilter, searchQuery])

    const upcomingBookings = useMemo(() => {
        return filteredBookings.filter((b) => isBookingUpcoming(b))
    }, [filteredBookings])

    const pastBookings = useMemo(() => {
        return filteredBookings.filter((b) => !isBookingUpcoming(b))
    }, [filteredBookings])

    const renderBookingCard = (b, isPast = false) => {
        const isCancelled = (b.status || "").toLowerCase() === "cancelled"

        return (
            <TiltCard3D key={b.id} className="h-full">
                <div className="bg-white rounded-2xl overflow-hidden border border-gray-200/90 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-full group">
                    {/* Image Banner */}
                    <div className="relative h-48 bg-slate-100 overflow-hidden">
                        <img
                            src={b.court_image || heroCourtImg}
                            alt={b.court_name || "Padel Court"}
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />

                        {/* Status Badge */}
                        <div className="absolute top-3 right-3">
                            {isCancelled ? (
                                <span className="px-2.5 py-1 rounded-md bg-rose-700 text-white text-[11px] font-semibold inline-flex items-center gap-1">
                                    <XIcon className="w-3 h-3" />
                                    <span>Cancelled</span>
                                </span>
                            ) : isPast ? (
                                <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1">
                                    <CheckCircleIcon className="w-3 h-3" />
                                    <span>Completed</span>
                                </span>
                            ) : (
                                <span className="px-2.5 py-1 rounded-md bg-white/95 text-slate-900 text-[11px] font-semibold border border-stone-200 inline-flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                    <span>Confirmed</span>
                                </span>
                            )}
                        </div>

                        {/* Court Environment */}
                        <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-sm px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                            {b.court_environment || "Indoor"}
                        </div>

                        {/* Date & Time Overlay Bar */}
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                            <div className="flex items-center gap-1.5 text-xs font-medium bg-slate-950/85 backdrop-blur-sm px-2.5 py-1 rounded-md">
                                <CalendarIcon className="w-3.5 h-3.5 text-slate-300" />
                                <span>{String(b.date).slice(0, 10)}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-slate-950/85 backdrop-blur-sm px-2.5 py-1 rounded-md tabular-nums">
                                <ClockIcon className="w-3.5 h-3.5" />
                                <span>{b.time_slot} ({b.duration || "60"}m)</span>
                            </div>
                        </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                            <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                                <MapPinIcon className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                                <span className="truncate">{b.court_venue || b.venue || "Downtown Arena"}</span>
                            </div>
                            <h3 className="font-bold text-lg text-slate-900 mb-3">
                                {b.court_name || `Court #${b.court_id}`}
                            </h3>

                            {/* Cancellation Reason if cancelled */}
                            {isCancelled && b.cancel_reason && (
                                <div className="mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-start gap-1.5">
                                    <span className="font-semibold text-rose-700 shrink-0">Reason:</span>
                                    <span className="italic">"{b.cancel_reason}"</span>
                                </div>
                            )}

                            {/* Match Details Grid */}
                            <div className="grid grid-cols-2 gap-2 text-xs bg-stone-50 p-3 rounded-lg border border-stone-200/80 mb-4">
                                <div>
                                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">Match Type</span>
                                    <span className="font-semibold text-slate-800">{b.match_type || "Public Match"}</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">Gender</span>
                                    <span className="font-semibold text-slate-800">{b.gender || "Mixed"}</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">Players</span>
                                    <span className="font-semibold text-slate-800">{b.player_limit || 4} Players</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block text-[10px] uppercase font-semibold tracking-wider">Age Group</span>
                                    <span className="font-semibold text-slate-800">{b.age_range || "18 - 45 yrs"}</span>
                                </div>
                            </div>

                            {/* Admin User Info */}
                            {user?.role === "admin" && b.user_email && (
                                <div className="mb-3 p-2.5 bg-emerald-50/70 rounded-lg text-xs text-emerald-950 border border-emerald-200/70">
                                    <span className="font-semibold block text-[10px] uppercase tracking-wider text-emerald-800">Member Account</span>
                                    <span className="truncate block font-medium">{b.user_name || "Member"} • {b.user_email}</span>
                                </div>
                            )}
                        </div>

                        {/* Card Footer: Price, Payment Status & Actions */}
                        <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                            <div className="tabular-nums">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                    <span className="text-[11px] text-slate-400 font-medium">Total Fee</span>
                                    {b.payment_method === "card" || b.payment_status === "paid" ? (
                                        <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                            <CreditCardIcon className="w-3 h-3" />
                                            <span>Card Paid</span>
                                        </span>
                                    ) : (
                                        <span className="text-[10px] bg-amber-50 border border-amber-200 text-amber-800 font-semibold px-2 py-0.5 rounded-md">
                                            Cash on Visit
                                        </span>
                                    )}
                                </div>
                                <span className="text-lg font-bold text-slate-900">
                                    PKR {Math.round(Number(b.total_price ?? 0)).toLocaleString()}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                {!isCancelled && !isPast && (
                                    <button
                                        type="button"
                                        onClick={() => handleCancel(b.id)}
                                        className="text-xs text-rose-700 hover:text-white hover:bg-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                )}
                                <Link
                                    to="/courts"
                                    className="text-xs bg-slate-900 hover:bg-emerald-900 text-white px-3.5 py-1.5 rounded-lg font-semibold transition cursor-pointer"
                                >
                                    {isPast ? "Book Again" : "View Court"}
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </TiltCard3D>
        )
    }

    return (
        <div className="min-h-screen flex flex-col bg-[#F8F9F8] text-slate-900 font-sans">
            <Helmet>
                <title>Padel Pulse | Court Bookings</title>
                <link rel="icon" href={`${favIcon}?v=1`} />
            </Helmet>

            <Header />

            {/* Hero Banner */}
            <section className="bg-slate-950 text-white border-b border-slate-800 py-12 md:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400 block mb-2">
                                {user?.role === "admin" ? "Club Schedule Administration" : "Member Reservations"}
                            </span>
                            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                                {user?.role === "admin" ? "All Venue Bookings" : "Court Bookings"}
                            </h1>
                            <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-xl">
                                {user?.role === "admin"
                                    ? "Monitor member court reservations, time slots, and payment statuses across venues."
                                    : "Review upcoming match reservations, slot times, and booking passes."}
                            </p>
                        </div>

                        {/* Status Filter Pills */}
                        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
                            {[
                                { key: "all", label: "All Bookings" },
                                { key: "confirmed", label: "Confirmed" },
                                { key: "cancelled", label: "Cancelled" }
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    onClick={() => setStatusFilter(tab.key)}
                                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                                        statusFilter === tab.key
                                            ? "bg-emerald-600 text-white shadow"
                                            : "text-gray-300 hover:text-white"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Search and Action Bar */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 w-full">
                <div className="bg-white rounded-2xl shadow-xl border border-gray-200/80 p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full md:w-96">
                        <input
                            type="text"
                            placeholder="Search by court, venue, match type, or date..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                        <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery("")}
                                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 text-sm cursor-pointer"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-4 text-xs font-semibold text-gray-500 w-full md:w-auto justify-between md:justify-end">
                        <span>
                            Showing {filteredBookings.length} {filteredBookings.length === 1 ? "Reservation" : "Reservations"}
                        </span>
                        <Link
                            to="/courts"
                            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                            <span>+</span> Book Another Court
                        </Link>
                    </div>
                </div>

                {/* Guest Warning */}
                {!user && (
                    <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
                                <CalendarIcon className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-amber-950">Guest Access</h4>
                                <p className="text-xs text-amber-800">Sign in to view your reserved court matches and booking passes.</p>
                            </div>
                        </div>
                        <Link
                            to="/login"
                            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-xs font-semibold transition shrink-0"
                        >
                            Sign in
                        </Link>
                    </div>
                )}
            </section>

            {/* Main Bookings Container */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24 flex-1 w-full space-y-12">
                {bookingsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 3 }).map((_, idx) => (
                            <div key={idx} className="bg-white rounded-xl h-80 animate-pulse border border-stone-200" />
                        ))}
                    </div>
                ) : filteredBookings.length === 0 ? (
                    /* Global Empty State */
                    <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-stone-200 max-w-md mx-auto my-12">
                        <div className="w-11 h-11 bg-stone-100 text-slate-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                            <CalendarIcon className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mb-1">No Court Bookings Found</h3>
                        <p className="text-xs text-slate-500 leading-relaxed mb-5">
                            {user
                                ? "No reservations match your filter. Browse available courts to reserve a time slot."
                                : "Please sign in to view your court reservations."}
                        </p>
                        <Link
                            to="/courts"
                            className="bg-emerald-800 hover:bg-emerald-900 text-white px-5 py-2.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1.5"
                        >
                            <span>Explore Courts</span>
                            <span>&rarr;</span>
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* Section 1: Upcoming Bookings */}
                        <section>
                            <div className="flex items-center justify-between mb-5 pb-3 border-b border-stone-200">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center">
                                        <CalendarIcon className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                                            Upcoming Matches
                                        </h2>
                                        <p className="text-xs text-slate-500">
                                            Scheduled reservations
                                        </p>
                                    </div>
                                </div>
                                <span className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold px-3 py-1 rounded-md tabular-nums">
                                    {upcomingBookings.length} {upcomingBookings.length === 1 ? "Slot" : "Slots"}
                                </span>
                            </div>

                            {upcomingBookings.length === 0 ? (
                                <div className="bg-white rounded-xl p-6 text-center border border-stone-200 text-slate-500">
                                    <p className="text-xs font-medium text-slate-500">No upcoming court reservations.</p>
                                    <Link to="/courts" className="text-xs text-emerald-800 hover:underline font-semibold mt-1 inline-block">
                                        Book a court &rarr;
                                    </Link>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {upcomingBookings.map((b) => renderBookingCard(b, false))}
                                </div>
                            )}
                        </section>

                        {/* Section 2: Past Bookings */}
                        {pastBookings.length > 0 && (
                            <section className="pt-6 border-t border-stone-200">
                                <div className="flex items-center justify-between mb-5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 text-slate-700 flex items-center justify-center">
                                            <ClockIcon className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                                                Past Matches
                                            </h2>
                                            <p className="text-xs text-slate-500">
                                                Completed reservations and booking history
                                            </p>
                                        </div>
                                    </div>
                                    <span className="bg-stone-100 border border-stone-200 text-slate-700 text-xs font-semibold px-3 py-1 rounded-md tabular-nums">
                                        {pastBookings.length} {pastBookings.length === 1 ? "Match" : "Matches"}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {pastBookings.map((b) => renderBookingCard(b, true))}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </main>

            {/* Cancel Booking Modal */}
            <CancelModal
                isOpen={cancelModal}
                onClose={() => setCancelModal(false)}
                bookingId={cancellingId}
            />

            <Footer />
        </div>
    )
}
