import { useState, useEffect, useRef } from "react"
import { Link, useSearchParams } from "react-router"
import { Helmet } from "react-helmet-async"
import Header from "../components/Header"
import Footer from "../components/Footer"
import tournamentHeroImg from "../assets/hero4.webp"
import { useSelector } from "react-redux"
import AuthAlertModal from "../components/AuthAlertModal"
import favIcon from "../assets/tournamentFavIcon.png"
import TournamentModal from "../components/TournamentModal"
import InvitesModal from "../components/InvitesModal"
import TournamentCheckoutModal from "../components/TournamentCheckoutModal"
import ConfirmDialog from "../components/ConfirmDialog"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { getAllTournaments, getTeamApprovalStatus, deleteTournament } from "../services/tournamentService"
import toast from "react-hot-toast"
import VenueMap from "../components/VenueMap"
import {
    AlertTriangleIcon,
    ArrowRightIcon,
    CalendarIcon,
    CheckCircleIcon,
    ClockIcon,
    CreditCardIcon,
    ExternalLinkIcon,
    MapPinIcon,
    PencilIcon,
    PlusIcon,
    TrashIcon,
    TrophyIcon,
    XIcon
} from "../components/Icons"

const STATUS_DOT_MAP = {
    "Registration Open": "bg-emerald-600",
    "Upcoming": "bg-sky-600",
    "Ongoing": "bg-amber-600",
    "Completed": "bg-slate-500",
    "Cancelled": "bg-rose-600",
}

export default function TournamentsPage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const confirmedParam = searchParams.get("confirmed")
    const confirmedTournament = searchParams.get("tournament")
    const confirmedEmail = searchParams.get("email")

    const [confirmedBanner, setConfirmedBanner] = useState(() =>
        confirmedParam === "true"
            ? { tournament: confirmedTournament, email: confirmedEmail }
            : null
    )
    const handledConfirmRef = useRef(false)

    const [selectedCategory, setSelectedCategory] = useState("all")
    const [selectedLevel, setSelectedLevel] = useState("all")
    const [authAlertOpen, setAuthAlertOpen] = useState(false)
    const [tournamentModal, setTournamentModal] = useState(false)
    const [editingTournament, setEditingTournament] = useState(null)
    const [invitesModal, setInvitesModal] = useState(false)
    const [checkoutModal, setCheckoutModal] = useState(false)
    const [mapModal, setMapModal] = useState(false)
    const [selectedTournament, setSelectedTournament] = useState(null)
    const [checkoutTeamStatus, setCheckoutTeamStatus] = useState(null)
    const [tournamentToDelete, setTournamentToDelete] = useState(null)
    const [deletingTournament, setDeletingTournament] = useState(false)

    const user = useSelector((state) => state.auth.user)
    const queryClient = useQueryClient()

    useEffect(() => {
        if (confirmedParam === "true") {
            setConfirmedBanner({ tournament: confirmedTournament, email: confirmedEmail })
            if (!handledConfirmRef.current) {
                handledConfirmRef.current = true
                toast.success(
                    `Roster spot confirmed for ${confirmedTournament || "the tournament"}.`,
                    { id: "confirm-invite-toast" }
                )
            }
            setSearchParams({}, { replace: true })
        }
    }, [confirmedParam, confirmedTournament, confirmedEmail, setSearchParams])

    const {
        data: tournamentData,
        isLoading: tournamentsLoading,
        isError: tournamentsError,
        refetch
    } = useQuery({
        queryKey: ["tournaments"],
        queryFn: getAllTournaments
    })

    const tournamentList = Array.isArray(tournamentData)
        ? tournamentData
        : (tournamentData?.tournaments || tournamentData?.data || [])

    const { data: teamStatuses = {}, refetch: refetchTeamStatuses } = useQuery({
        queryKey: ["teamStatuses", user?.id, tournamentList.map((t) => t.id).join(",")],
        queryFn: async () => {
            if (!user?.id || !tournamentList.length) return {}
            const map = {}
            await Promise.all(
                tournamentList.map(async (t) => {
                    try {
                        const status = await getTeamApprovalStatus(t.id, user.id)
                        map[t.id] = status
                    } catch {
                        // ignore if user hasn't invited anyone yet
                    }
                })
            )
            return map
        },
        enabled: !!user?.id && tournamentList.length > 0,
        staleTime: 5000,
    })

    const filteredTournaments = tournamentList.filter((t) => {
        const cat = (t.category || "").toLowerCase()
        const lvl = (t.level || "").toLowerCase()
        const matchesCat = selectedCategory === "all" || cat === selectedCategory.toLowerCase()
        const matchesLvl = selectedLevel === "all" || lvl === selectedLevel.toLowerCase()
        return matchesCat && matchesLvl
    })

    const handleOpenMap = (tournament) => {
        setSelectedTournament(tournament)
        setMapModal(true)
    }

    const handleAddTournament = () => {
        if (!user) {
            setAuthAlertOpen(true)
            return
        }
        setEditingTournament(null)
        setTournamentModal(true)
    }

    const handleEditTournament = (tournament) => {
        setEditingTournament(tournament)
        setTournamentModal(true)
    }

    const handleDeleteTournament = (tournamentId, tournamentTitle = "this tournament") => {
        setTournamentToDelete({ id: tournamentId, title: tournamentTitle })
    }

    const confirmDeleteTournament = async () => {
        if (!tournamentToDelete) return
        try {
            setDeletingTournament(true)
            await deleteTournament(tournamentToDelete.id)
            queryClient.invalidateQueries({ queryKey: ["tournaments"] })
            setTournamentToDelete(null)
            toast.success("Tournament deleted successfully")
        } catch (error) {
            console.error("Failed to delete tournament:", error)
            toast.error(error?.response?.data?.message || "Failed to delete tournament")
        } finally {
            setDeletingTournament(false)
        }
    }

    const handleJoinTournament = (tournament) => {
        if (!user) {
            setAuthAlertOpen(true)
            return
        }
        setSelectedTournament(tournament)
        setInvitesModal(true)
    }

    const handleOpenCheckout = (tournament, status) => {
        setSelectedTournament(tournament)
        setCheckoutTeamStatus(status)
        setCheckoutModal(true)
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return "TBA"
        const d = new Date(dateStr)
        return isNaN(d.getTime())
            ? dateStr
            : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    }

    return (
        <div className="min-h-screen flex flex-col bg-[#F8F9F8] text-slate-900 font-sans">
            <Helmet>
                <title>Tournaments | Padel Pulse</title>
                <link rel="icon" href={favIcon} />
            </Helmet>

            <Header />

            {/* Editorial Club Hero */}
            <section className="bg-slate-950 text-white border-b border-slate-800 pt-14 pb-20 md:pt-16 md:pb-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                        <div className="lg:col-span-7 flex flex-col items-start gap-5">
                            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                                <TrophyIcon className="w-4 h-4" />
                                <span>Official Tournament Circuit</span>
                            </span>

                            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                                Compete across sanctioned leagues and club opens.
                            </h1>

                            <p className="text-slate-300 text-base max-w-2xl leading-relaxed">
                                Register your squad, confirm teammate rosters by email, inspect venue locations, and manage tournament entry in one unified schedule.
                            </p>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <a
                                    href="#tournament-list"
                                    className="px-6 py-3 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white font-semibold text-sm transition inline-flex items-center gap-2"
                                >
                                    <span>Browse Tournaments</span>
                                    <ArrowRightIcon className="w-4 h-4" />
                                </a>
                                {user?.role === "admin" && (
                                    <button
                                        onClick={handleAddTournament}
                                        className="px-5 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-700 font-semibold text-sm transition inline-flex items-center gap-2 cursor-pointer"
                                    >
                                        <PlusIcon className="w-4 h-4 text-emerald-400" />
                                        <span>New Tournament</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Hero Image Card */}
                        <div className="lg:col-span-5">
                            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl relative">
                                <img
                                    src={tournamentHeroImg}
                                    alt="Padel Championship Arena"
                                    className="w-full h-72 sm:h-88 object-cover object-center"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                                <div className="absolute bottom-0 inset-x-0 p-5 border-t border-white/10 bg-slate-950/80 backdrop-blur-sm">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                                            Featured Championship
                                        </span>
                                        <span className="text-xs font-semibold text-slate-200 tabular-nums">
                                            PKR 500,000 Pool
                                        </span>
                                    </div>
                                    <h3 className="text-white font-semibold text-base">Pulse Summer Grand Open 2026</h3>
                                    <p className="text-xs text-slate-400 mt-0.5">Center Court Arena • Nov 14–16 • 32 Teams</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Filter & Category Navigation */}
            <section id="tournament-list" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-20 w-full">
                {/* Confirmation Alert Banner */}
                {confirmedBanner && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm mb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                                <CheckCircleIcon className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-emerald-950">Roster Spot Confirmed</h4>
                                <p className="text-xs text-emerald-800 mt-0.5">
                                    {confirmedBanner.email ? `${confirmedBanner.email} has` : "You have"} confirmed participation for{" "}
                                    <strong>{confirmedBanner.tournament || "the tournament"}</strong>. Once all teammates confirm, the team captain can proceed to checkout.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setConfirmedBanner(null)}
                            className="text-emerald-700 hover:text-emerald-950 p-1.5 rounded-lg hover:bg-emerald-100 transition cursor-pointer"
                            aria-label="Dismiss banner"
                        >
                            <XIcon className="w-4 h-4" />
                        </button>
                    </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-4 sm:p-5 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
                    {/* Category Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: "all", label: "All Events" },
                            { key: "knockout", label: "Knockout Opens" },
                            { key: "mixed", label: "Mixed Doubles" },
                            { key: "amateur", label: "Amateur Series" },
                            { key: "league", label: "Seasonal Leagues" }
                        ].map((cat) => (
                            <button
                                key={cat.key}
                                onClick={() => setSelectedCategory(cat.key)}
                                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                                    selectedCategory === cat.key
                                        ? "bg-slate-900 text-white"
                                        : "text-slate-600 hover:bg-stone-100 hover:text-slate-900"
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    {/* Skill Level Dropdown & Add Button */}
                    <div className="flex flex-wrap items-center gap-3 justify-between lg:justify-end">
                        <div className="flex items-center gap-2">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Division</label>
                            <select
                                value={selectedLevel}
                                onChange={(e) => setSelectedLevel(e.target.value)}
                                className="bg-stone-50 border border-stone-300 text-slate-800 text-xs sm:text-sm rounded-lg px-3 py-2 font-medium focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                            >
                                <option value="all">All Divisions</option>
                                <option value="beginner">Beginner (1.0 - 2.5)</option>
                                <option value="intermediate">Intermediate (3.0 - 4.0)</option>
                                <option value="advanced">Advanced / Pro (4.5+)</option>
                                <option value="open">Open (All Ratings)</option>
                            </select>
                        </div>

                        {user?.role === "admin" && (
                            <button
                                onClick={handleAddTournament}
                                className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-semibold transition inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <PlusIcon className="w-4 h-4" />
                                <span>Add Tournament</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Guest Alert Banner */}
                {!user && (
                    <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
                                <AlertTriangleIcon className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-amber-950">Guest Access</h4>
                                <p className="text-xs text-amber-800">Sign in to assemble a team, send roster invites, and complete tournament registration.</p>
                            </div>
                        </div>
                        <Link
                            to="/login"
                            state={{ from: "/tournaments" }}
                            className="w-full sm:w-auto text-center px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition whitespace-nowrap"
                        >
                            Sign in
                        </Link>
                    </div>
                )}
            </section>

            {/* Tournaments Grid Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-stone-200">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                            Tournament Directory
                        </h2>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Showing {filteredTournaments.length} {filteredTournaments.length === 1 ? "event" : "events"}
                        </p>
                    </div>
                    {user?.role === "admin" && (
                        <button
                            onClick={handleAddTournament}
                            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-slate-800 text-xs font-semibold transition cursor-pointer"
                        >
                            <PlusIcon className="w-3.5 h-3.5 text-emerald-800" />
                            <span>Create Tournament</span>
                        </button>
                    )}
                </div>

                {tournamentsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-white rounded-xl border border-stone-200 p-5 animate-pulse flex flex-col gap-4">
                                <div className="h-44 bg-stone-200 rounded-lg w-full" />
                                <div className="h-5 bg-stone-200 rounded w-3/4" />
                                <div className="h-4 bg-stone-100 rounded w-full" />
                                <div className="h-4 bg-stone-100 rounded w-2/3" />
                                <div className="h-10 bg-stone-200 rounded-lg w-full mt-auto" />
                            </div>
                        ))}
                    </div>
                ) : tournamentsError ? (
                    <div className="bg-white border border-rose-200 rounded-xl p-8 text-center max-w-md mx-auto">
                        <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center mx-auto mb-3">
                            <AlertTriangleIcon className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mb-1">Failed to load tournaments</h3>
                        <p className="text-xs text-slate-500 mb-4">An error occurred while fetching tournament data.</p>
                        <button
                            onClick={() => refetch()}
                            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                        >
                            Try Again
                        </button>
                    </div>
                ) : filteredTournaments.length === 0 ? (
                    <div className="bg-white border border-stone-200 rounded-xl p-12 text-center max-w-md mx-auto">
                        <div className="w-11 h-11 rounded-lg bg-stone-100 text-slate-600 flex items-center justify-center mx-auto mb-3">
                            <TrophyIcon className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mb-1">No Tournaments Found</h3>
                        <p className="text-xs text-slate-500 mb-5">
                            No tournaments match your current category or skill division filters.
                        </p>
                        {user?.role === "admin" && (
                            <button
                                onClick={handleAddTournament}
                                className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition cursor-pointer"
                            >
                                Create First Tournament
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredTournaments.map((tournament) => {
                            const banner = tournament.image_url || tournament.imageUrl || tournamentHeroImg
                            const title = tournament.title || tournament.name || "Padel Tournament"
                            const status = tournament.status || "Registration Open"
                            const dotColor = STATUS_DOT_MAP[status] || tournament.status_color || "bg-emerald-600"
                            const venue = tournament.venue || "Center Court Arena - Downtown"
                            const prize = tournament.prize || "PKR 100,000 Cash Pool"
                            const entryFee = tournament.entry_fee || tournament.entryFee || "PKR 5,000 / team"
                            const startDate = tournament.start_date || tournament.startDate
                            const endDate = tournament.end_date || tournament.endDate
                            const teamStatus = teamStatuses[tournament.id]

                            return (
                                <article
                                    key={tournament.id || tournament._id}
                                    className="bg-white rounded-xl border border-stone-200 shadow-xs hover:shadow-md hover:border-stone-300 transition-all duration-200 overflow-hidden flex flex-col"
                                >
                                    {/* Banner Image */}
                                    <div className="relative h-44 bg-slate-900 overflow-hidden border-b border-stone-200">
                                        <img
                                            src={banner}
                                            alt={title}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/20" />

                                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-sm text-[11px] font-semibold text-slate-900 shadow-xs border border-stone-200/80">
                                                <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                                                <span>{status}</span>
                                            </span>

                                            {user?.role === "admin" && (
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditTournament(tournament)}
                                                        className="bg-slate-950/85 hover:bg-slate-950 text-white px-2.5 py-1 rounded-md backdrop-blur-sm text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1 border border-white/15"
                                                        title="Edit tournament"
                                                    >
                                                        <PencilIcon className="w-3 h-3" />
                                                        <span>Edit</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteTournament(tournament.id, title)}
                                                        className="bg-rose-700/90 hover:bg-rose-700 text-white px-2.5 py-1 rounded-md backdrop-blur-sm text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1"
                                                        title="Delete tournament"
                                                    >
                                                        <TrashIcon className="w-3 h-3" />
                                                        <span>Delete</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Card Content */}
                                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-800 mb-1.5">
                                                <span>{tournament.category || "Knockout"}</span>
                                                <span className="text-stone-300">•</span>
                                                <span className="capitalize">{tournament.level || "Open"}</span>
                                            </div>

                                            <h3 className="text-lg font-bold text-slate-900 leading-snug mb-1.5">
                                                {title}
                                            </h3>

                                            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                                                {tournament.description || "Official padel tournament featuring bracket play and cash prizes."}
                                            </p>

                                            {/* Prize & Entry Grid */}
                                            <div className="grid grid-cols-2 gap-3 bg-stone-50 border border-stone-200/80 rounded-lg p-3 mb-4 tabular-nums">
                                                <div>
                                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                                                        Prize Pool
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-900 truncate block mt-0.5">
                                                        {prize}
                                                    </span>
                                                </div>
                                                <div className="border-l border-stone-200 pl-3">
                                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                                                        Entry Fee
                                                    </span>
                                                    <span className="text-xs font-bold text-emerald-800 truncate block mt-0.5">
                                                        {entryFee}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Schedule & Venue + Explore Location */}
                                            <div className="space-y-2.5 text-xs text-slate-600 pt-1">
                                                <div className="flex items-center gap-2">
                                                    <CalendarIcon className="w-4 h-4 text-slate-400 shrink-0" />
                                                    <span className="font-medium text-slate-800">
                                                        {formatDate(startDate)} — {formatDate(endDate)}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <MapPinIcon className="w-4 h-4 text-emerald-800 shrink-0" />
                                                        <span className="text-slate-700 font-medium truncate" title={venue}>
                                                            {venue}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenMap(tournament)}
                                                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-200 bg-stone-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-900 text-[11px] font-semibold transition cursor-pointer"
                                                        title="Open venue map"
                                                    >
                                                        <span>Explore location</span>
                                                        <ExternalLinkIcon className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Footer CTA */}
                                        <div className="pt-3 border-t border-stone-100">
                                            {teamStatus?.isPaid ? (
                                                <div className="w-full py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold text-xs text-center flex items-center justify-center gap-1.5">
                                                    <CheckCircleIcon className="w-4 h-4 text-emerald-700" />
                                                    <span>Team Registered &amp; Paid</span>
                                                </div>
                                            ) : teamStatus?.allConfirmed ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenCheckout(tournament, teamStatus)}
                                                    className="w-full py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-2"
                                                >
                                                    <CreditCardIcon className="w-4 h-4" />
                                                    <span>All Confirmed — Proceed to Checkout</span>
                                                </button>
                                            ) : teamStatus?.hasInvites ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleJoinTournament(tournament)}
                                                    className="w-full py-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-2"
                                                >
                                                    <ClockIcon className="w-4 h-4 text-amber-700" />
                                                    <span>Awaiting Teammates ({teamStatus.confirmedCount}/{teamStatus.totalInvited} Confirmed)</span>
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => handleJoinTournament(tournament)}
                                                    className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-emerald-900 text-white font-semibold text-sm transition cursor-pointer flex items-center justify-center gap-2"
                                                >
                                                    <span>Register Team</span>
                                                    <ArrowRightIcon className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                )}
            </section>

            {/* Auth Required Alert Modal */}
            <AuthAlertModal
                isOpen={authAlertOpen}
                onClose={() => setAuthAlertOpen(false)}
                title="Login Required to Register"
                message="You must be logged in to register a team for tournaments. Please sign in to submit your team entry."
                redirectPath="/login"
                redirectState={{ from: "/tournaments" }}
            />

            <Footer />

            <TournamentModal
                isOpen={tournamentModal}
                onClose={() => {
                    setTournamentModal(false)
                    setEditingTournament(null)
                }}
                tournament={editingTournament}
            />

            <InvitesModal
                isOpen={invitesModal}
                onClose={() => {
                    setInvitesModal(false)
                    refetchTeamStatuses()
                }}
                selectedTournament={selectedTournament}
            />

            <TournamentCheckoutModal
                isOpen={checkoutModal}
                onClose={() => setCheckoutModal(false)}
                tournament={selectedTournament}
                teamStatus={checkoutTeamStatus}
                onPaymentSuccess={async () => {
                    await Promise.all([
                        queryClient.invalidateQueries({ queryKey: ["tournaments"] }),
                        refetchTeamStatuses()
                    ])
                }}
            />

            <VenueMap
                title={selectedTournament?.title}
                venue={selectedTournament?.venue}
                lat={selectedTournament?.latitude}
                lng={selectedTournament?.longitude}
                onClose={() => setMapModal(false)}
                isOpen={mapModal}
            />

            <ConfirmDialog
                isOpen={Boolean(tournamentToDelete)}
                title="Delete tournament?"
                message={`This will permanently remove ${tournamentToDelete?.title || "this tournament"}.`}
                confirmLabel="Delete tournament"
                isLoading={deletingTournament}
                onConfirm={confirmDeleteTournament}
                onCancel={() => setTournamentToDelete(null)}
            />
        </div>
    )
}
