import { useState } from "react"
import toast from "react-hot-toast"
import { Helmet } from "react-helmet-async"
import { useSelector } from "react-redux"
import { Link } from "react-router"
import Header from "../components/Header"
import Footer from "../components/Footer"
import CourtModal from "../components/CourtModal"
import favIcon from "../assets/favIcon.jfif"
import heroCourtImg from "../assets/hero_court.jpg"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { getAllCourts, deleteCourt } from "../services/courtService"
import CourtBookingModal from "../components/CourtBookingModal"
import AuthAlertModal from "../components/AuthAlertModal"
import UpdateCourtModal from "../components/UpdateCourtModal"
import ConfirmDialog from "../components/ConfirmDialog"
import { MapPinIcon, PencilIcon, TrashIcon } from "../components/Icons"

export default function CourtsPage() {
    const user = useSelector((state) => state.auth.user)
    const queryClient = useQueryClient()
    const [isCourtModalOpen, setIsCourtModalOpen] = useState(false)
    const [selectedType, setSelectedType] = useState("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [bookingModalOpen, setBookingModalOpen] = useState(false)
    const [selectedCourt, setSelectedCourt] = useState(null)
    const [authAlertOpen, setAuthAlertOpen] = useState(false)
    const [updateModalOpen, setUpdateModalOpen] = useState(false)
    const [editForm, setEditForm] = useState({})
    const [courtToDelete, setCourtToDelete] = useState(null)
    const [deletingCourt, setDeletingCourt] = useState(false)

    const { data: courts, isLoading: courtsLoading } = useQuery({
        queryKey: ["courts"],
        queryFn: getAllCourts
    })

    const courtList = Array.isArray(courts) ? courts : (courts?.data || [])

    const filteredCourts = courtList.filter((court) => {
        const matchesType = selectedType === "all" || (court.environment || "").toLowerCase() === selectedType.toLowerCase()
        const query = searchQuery.toLowerCase()
        const matchesSearch =
            (court.name || "").toLowerCase().includes(query) ||
            (court.venue || "").toLowerCase().includes(query) ||
            (court.surface || "").toLowerCase().includes(query)
        return matchesType && matchesSearch
    })

    const handleOpenBooking = (court) => {
        if (!user) {
            setAuthAlertOpen(true)
            return
        }
        setSelectedCourt(court)
        setBookingModalOpen(true)
    }

    const handleDelete = (courtId, courtName = "this court") => {
        setCourtToDelete({ id: courtId, name: courtName })
    }

    const confirmDeleteCourt = async () => {
        if (!courtToDelete) return
        try {
            setDeletingCourt(true)
            await deleteCourt(courtToDelete.id)
            queryClient.invalidateQueries({ queryKey: ["courts"] })
            setCourtToDelete(null)
            toast.success("Court deleted successfully")
        } catch (error) {
            console.error("Failed to delete court:", error)
            toast.error(error?.response?.data?.message || error?.message || "Failed to delete court")
        } finally {
            setDeletingCourt(false)
        }
    }

    const handleOpenUpdate = (court) => {
        setSelectedCourt(court)
        setEditForm(court)
        setUpdateModalOpen(true)
    }

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-gray-900 font-sans">
            <Helmet>
                <title>Padel Pulse | Reserve Padel Courts</title>
                <link rel="icon" href={`${favIcon}?v=1`} />
            </Helmet>

            <Header />

            {/* Hero Banner */}
            <section className="bg-slate-950 text-white border-b border-slate-800 py-12 md:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400 block mb-2">
                                Court Directory
                            </span>
                            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                                Book a Court
                            </h1>
                            <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-xl">
                                Select from indoor panoramic glass arenas and outdoor courts with live time-slot availability.
                            </p>
                        </div>

                        {/* Quick filter pill buttons */}
                        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
                            {[
                                { key: "all", label: "All Courts" },
                                { key: "indoor", label: "Indoor Glass" },
                                { key: "outdoor", label: "Outdoor" }
                            ].map((btn) => (
                                <button
                                    key={btn.key}
                                    onClick={() => setSelectedType(btn.key)}
                                    className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition cursor-pointer ${selectedType === btn.key
                                            ? "bg-emerald-800 text-white"
                                            : "text-slate-300 hover:text-white"
                                        }`}
                                >
                                    {btn.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Search and Filters Bar */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10 w-full">
                <div className="bg-white rounded-2xl shadow-xl border border-gray-200/80 p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full md:w-96">
                        <input
                            type="text"
                            placeholder="Search by venue, court name, or surface..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 border border-gray-300 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                        <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-semibold text-gray-500 w-full md:w-auto justify-between md:justify-end">
                        <span>Showing {filteredCourts.length} Available Courts</span>
                        {user?.role === "admin" && (
                            <button
                                onClick={() => setIsCourtModalOpen(true)}
                                className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                            >
                                <span>+</span> Add Court
                            </button>
                        )}
                    </div>
                </div>

                {/* Guest Alert Banner */}
                {!user && (
                    <div className="mt-4 bg-amber-50 border border-amber-200/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                        <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 flex-shrink-0">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-amber-900">You are browsing as a guest</h4>
                                <p className="text-xs text-amber-700">Please log in to book a court, reserve time slots, and confirm your bookings.</p>
                            </div>
                        </div>
                        <Link
                            to="/login"
                            state={{ from: "/courts" }}
                            className="w-full sm:w-auto text-center px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-sm transition whitespace-nowrap"
                        >
                            Go to Login
                        </Link>
                    </div>
                )}
            </section>

            {/* Court Grid */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
                {courtsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div key={idx} className="bg-white rounded-2xl h-96 animate-pulse border border-gray-200" />
                        ))}
                    </div>
                ) : filteredCourts.length === 0 ? (
                    <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-stone-200 max-w-md mx-auto">
                        <div className="w-11 h-11 bg-stone-100 text-slate-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                            <MapPinIcon className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mb-1">No Courts Found</h3>
                        <p className="text-xs text-slate-500">Try adjusting your search or environment filters.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredCourts.map((court) => (
                            <div
                                key={court.id}
                                className="bg-white rounded-xl overflow-hidden border border-stone-200 shadow-xs hover:shadow-md hover:border-stone-300 transition-all duration-200 flex flex-col"
                            >
                                {/* Image Header with Badge */}
                                <div className="relative h-52 overflow-hidden bg-stone-100 border-b border-stone-200">
                                    <img
                                        src={court.image_url || heroCourtImg}
                                        alt={court.name}
                                        className="w-full h-full object-cover object-center"
                                    />
                                    <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-sm px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                                        {court.environment || "indoor"}
                                    </div>

                                    <div className="absolute top-3 right-3 bg-white/95 text-slate-900 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-stone-200">
                                        {court.status || "Available Now"}
                                    </div>

                                    {/* Admin Action Buttons */}
                                    {user?.role === "admin" && (
                                        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 z-10">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenUpdate(court)}
                                                className="bg-slate-950/85 hover:bg-slate-950 text-white px-2.5 py-1 rounded-md backdrop-blur-sm text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1 border border-white/15"
                                                title="Edit court"
                                            >
                                                <PencilIcon className="w-3 h-3" />
                                                <span>Edit</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(court.id, court.name)}
                                                className="bg-rose-700/90 hover:bg-rose-700 text-white px-2.5 py-1 rounded-md backdrop-blur-sm text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1"
                                                title="Delete court"
                                            >
                                                <TrashIcon className="w-3 h-3" />
                                                <span>Delete</span>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Body Content */}
                                <div className="p-5 flex-1 flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-center text-xs text-slate-500 mb-1.5">
                                            <span className="font-medium text-slate-600 inline-flex items-center gap-1 truncate">
                                                <MapPinIcon className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                                                <span className="truncate">{court.venue || "Downtown Sports Hub"}</span>
                                            </span>
                                            <span className="font-semibold text-slate-800 shrink-0 tabular-nums">
                                                ★ {court.rating || "5.0"}
                                            </span>
                                        </div>

                                        <h3 className="font-bold text-lg text-slate-900 mb-2">{court.name}</h3>
                                        <p className="text-xs text-emerald-900 font-medium mb-4 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-md w-fit">
                                            {court.surface || "WPT Panoramic Blue Turf"}
                                        </p>
                                    </div>

                                    {/* Price and Action */}
                                    <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                                        <button
                                            onClick={() => handleOpenBooking(court)}
                                            className="bg-slate-900 hover:bg-emerald-900 text-white font-semibold px-4 py-2.5 rounded-lg text-xs sm:text-sm transition cursor-pointer"
                                        >
                                            Book Court
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <CourtBookingModal
                isOpen={bookingModalOpen}
                onClose={() => setBookingModalOpen(false)}
                court={selectedCourt}
            />

            {/* Auth Required Alert Modal */}
            <AuthAlertModal
                isOpen={authAlertOpen}
                onClose={() => setAuthAlertOpen(false)}
                title="Login Required to Book"
                message="You must be logged in to reserve and book a padel court. Please log in to choose your time slot and complete your booking."
                redirectPath="/login"
                redirectState={{ from: "/courts" }}
            />

            {/* Admin Add Court Modal */}
            <CourtModal
                isOpen={isCourtModalOpen}
                onClose={() => setIsCourtModalOpen(false)}
            />

            {/* Admin Update Court Modal */}
            <UpdateCourtModal
                isOpen={updateModalOpen}
                onClose={() => setUpdateModalOpen(false)}
                court={selectedCourt}
                editForm={editForm}
            />

            <ConfirmDialog
                isOpen={Boolean(courtToDelete)}
                title="Delete court?"
                message={`This will permanently remove ${courtToDelete?.name || "this court"}.`}
                confirmLabel="Delete court"
                isLoading={deletingCourt}
                onConfirm={confirmDeleteCourt}
                onCancel={() => setCourtToDelete(null)}
            />

            <Footer />
        </div>
    )
}
