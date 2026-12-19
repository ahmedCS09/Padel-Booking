import { useState, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { useSelector } from "react-redux"
import { Helmet } from "react-helmet-async"
import { Link } from "react-router"
import Header from "../components/Header"
import Footer from "../components/Footer"
import { getAllUsers } from "../services/userService"
import favIcon from "../assets/favIcon.jfif"
import { AlertTriangleIcon, MailIcon, RefreshIcon, ShieldCheckIcon, UsersIcon } from "../components/Icons"

export default function UsersPage() {
    const currentUser = useSelector((state) => state.auth.user)
    const [searchQuery, setSearchQuery] = useState("")
    const [roleFilter, setRoleFilter] = useState("all")

    const {
        data: rawUsers,
        isLoading,
        isError,
        refetch
    } = useQuery({
        queryKey: ["users"],
        queryFn: getAllUsers,
        enabled: Boolean(currentUser?.role === "admin")
    })

    const users = Array.isArray(rawUsers) ? rawUsers : (rawUsers?.users || rawUsers?.data || [])

    const filteredUsers = useMemo(() => {
        return users.filter((u) => {
            const matchesRole =
                roleFilter === "all" ||
                (roleFilter === "admin" && u.role === "admin") ||
                (roleFilter === "user" && (u.role === "user" || !u.role))

            const q = searchQuery.trim().toLowerCase()
            const matchesSearch =
                !q ||
                (u.name || "").toLowerCase().includes(q) ||
                (u.email || "").toLowerCase().includes(q) ||
                String(u.id).includes(q)

            return matchesRole && matchesSearch
        })
    }, [users, roleFilter, searchQuery])

    const totalUsers = users.length
    const totalAdmins = users.filter((u) => u.role === "admin").length
    const totalPlayers = totalUsers - totalAdmins

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-gray-900 font-sans">
            <Helmet>
                <title>Padel Pulse | User Directory & Administration</title>
                <link rel="icon" href={`${favIcon}?v=1`} />
            </Helmet>

            <Header />

            {/* Non-Admin Access Guard */}
            {currentUser?.role !== "admin" ? (
                <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex items-center justify-center">
                    <div className="bg-white rounded-3xl p-8 sm:p-12 text-center max-w-md w-full border border-gray-200/90 shadow-xl">
                        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto mb-5 text-3xl font-bold">
                            🔒
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 tracking-tight mb-2">
                            Administrator Access Only
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500 leading-relaxed mb-6">
                            This directory is restricted to verified venue administrators. Please sign in with an authorized admin account to manage registered members.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <Link
                                to="/"
                                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-bold transition"
                            >
                                Back to Home
                            </Link>
                            <Link
                                to="/courts"
                                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md transition"
                            >
                                Browse Courts
                            </Link>
                        </div>
                    </div>
                </main>
            ) : (
                <>
                    {/* Hero Section */}
                    <section className="bg-slate-950 text-white border-b border-slate-800 py-12 md:py-16">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                                <div>
                                    <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400 block mb-2">
                                        Platform Administration
                                    </span>
                                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                                        Registered Members
                                    </h1>
                                    <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-xl">
                                        View, filter, and oversee registered padel players and venue administrators across Padel Pulse.
                                    </p>
                                </div>

                                {/* Refresh Button */}
                                <button
                                    type="button"
                                    onClick={() => refetch()}
                                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 text-xs font-semibold transition inline-flex items-center gap-2 cursor-pointer"
                                >
                                    <RefreshIcon className="w-4 h-4 text-emerald-400" />
                                    <span>Sync Directory</span>
                                </button>
                            </div>

                            {/* Stat Highlights */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 tabular-nums">
                                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                                    <div className="w-11 h-11 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
                                        <UsersIcon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block">
                                            Total Accounts
                                        </span>
                                        <span className="text-2xl font-bold text-white">
                                            {totalUsers}
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                                    <div className="w-11 h-11 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
                                        <UsersIcon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block">
                                            Active Players
                                        </span>
                                        <span className="text-2xl font-bold text-white">
                                            {totalPlayers}
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                                    <div className="w-11 h-11 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
                                        <ShieldCheckIcon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block">
                                            Administrators
                                        </span>
                                        <span className="text-2xl font-bold text-white">
                                            {totalAdmins}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Filter and Search Bar */}
                    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 w-full">
                        <div className="bg-white rounded-2xl shadow-xl border border-gray-200/80 p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between items-center">
                            {/* Search Input */}
                            <div className="relative w-full md:w-96">
                                <input
                                    type="text"
                                    placeholder="Search by name, email, or user ID..."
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

                            {/* Role Filter Switcher */}
                            <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
                                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-gray-200 text-xs font-bold">
                                    {[
                                        { key: "all", label: `All (${totalUsers})` },
                                        { key: "user", label: `Players (${totalPlayers})` },
                                        { key: "admin", label: `Admins (${totalAdmins})` }
                                    ].map((tab) => (
                                        <button
                                            key={tab.key}
                                            onClick={() => setRoleFilter(tab.key)}
                                            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                                                roleFilter === tab.key
                                                    ? "bg-white text-gray-900 shadow-sm"
                                                    : "text-gray-500 hover:text-gray-900"
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Users Directory Table */}
                    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24 flex-1 w-full">
                        {isError ? (
                            <div className="bg-white border border-rose-200 rounded-xl p-8 text-center text-rose-700 max-w-md mx-auto">
                                <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center mx-auto mb-3">
                                    <AlertTriangleIcon className="w-5 h-5" />
                                </div>
                                <h3 className="font-semibold text-base text-slate-900 mb-1">Failed to Load User Directory</h3>
                                <p className="text-xs text-slate-500 mb-4">An error occurred while fetching registered accounts from the database.</p>
                                <button
                                    onClick={() => refetch()}
                                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                                >
                                    Retry Connection
                                </button>
                            </div>
                        ) : isLoading ? (
                            <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-4">
                                {Array.from({ length: 6 }).map((_, idx) => (
                                    <div key={idx} className="h-14 bg-stone-100 rounded-lg animate-pulse" />
                                ))}
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-stone-200 max-w-md mx-auto">
                                <div className="w-11 h-11 bg-stone-100 text-slate-600 rounded-lg flex items-center justify-center mx-auto mb-3">
                                    <UsersIcon className="w-5 h-5" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-900 mb-1">No Matching Accounts</h3>
                                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                                    No members matched your search query "{searchQuery}" or selected role filter.
                                </p>
                                <button
                                    onClick={() => { setSearchQuery(""); setRoleFilter("all"); }}
                                    className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                                >
                                    Clear Filters
                                </button>
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-emerald-700 shadow-lg shadow-slate-900/5 overflow-hidden">
                                {/* Desktop Table */}
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-gradient-to-r from-slate-900 to-emerald-950 border-b border-emerald-900 text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                                                <th className="py-4 px-6">Member</th>
                                                <th className="py-4 px-6">Email Address</th>
                                                <th className="py-4 px-6">Role</th>
                                                <th className="py-4 px-6 text-right">User ID</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 text-sm">
                                            {filteredUsers.map((u) => {
                                                const isAdmin = u.role === "admin"
                                                const initials = (u.name || "U")
                                                    .split(" ")
                                                    .map((n) => n[0])
                                                    .join("")
                                                    .toUpperCase()
                                                    .slice(0, 2)

                                                return (
                                                    <tr
                                                        key={u.id}
                                                        className={`group transition-colors ${
                                                            isAdmin
                                                                ? "bg-amber-50/30 hover:bg-amber-50/80"
                                                                : "bg-white hover:bg-emerald-50/70"
                                                        }`}
                                                    >
                                                        {/* Name & Avatar */}
                                                        <td className="py-4 px-6">
                                                            <div className="flex items-center gap-3">
                                                                <div
                                                                    className={`w-11 h-11 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-sm ring-2 ring-white ${
                                                                        isAdmin
                                                                            ? "bg-gradient-to-br from-amber-300 to-orange-500 text-white"
                                                                            : "bg-gradient-to-br from-emerald-400 to-teal-700 text-white"
                                                                    }`}
                                                                >
                                                                    {initials}
                                                                </div>
                                                                <div>
                                                                    <p className="font-bold text-gray-900 group-hover:text-emerald-950 transition-colors">
                                                                        {u.name || "Unnamed member"}
                                                                    </p>
                                                                    <p className="text-[11px] text-gray-400">
                                                                        {isAdmin ? "Venue Administrator" : "Club Player"}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Email */}
                                                        <td className="py-4 px-6 text-slate-600 font-medium">
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                                                                    <MailIcon className="w-4 h-4" />
                                                                </span>
                                                                <span className="truncate" title={u.email || ""}>{u.email || "No email on file"}</span>
                                                            </div>
                                                        </td>

                                                        {/* Role Badge */}
                                                        <td className="py-4 px-6">
                                                            {isAdmin ? (
                                                                <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm">
                                                                    <ShieldCheckIcon className="w-3.5 h-3.5 text-amber-800" />
                                                                    <span>Admin</span>
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm">
                                                                    <UsersIcon className="w-3.5 h-3.5 text-emerald-800" />
                                                                    <span>Player</span>
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* ID */}
                                                        <td className="py-4 px-6 text-right">
                                                            <span className="inline-flex font-mono text-xs font-bold text-slate-600 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg shadow-sm">
                                                                #{u.id}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </main>
                </>
            )}

            <Footer />
        </div>
    )
}
