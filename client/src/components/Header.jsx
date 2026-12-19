import { useState } from "react"
import toast from "react-hot-toast"
import { Link, NavLink, useNavigate } from "react-router"
import mainLogo from "../assets/mainLogo.png"
import axios from "axios"
import { useDispatch, useSelector } from "react-redux"
import { logoutUser } from "../store/authSlice"
import ProfileModal from "./ProfileModal"
import { XIcon } from "./Icons"

export default function Header() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)

    const dispatch = useDispatch()
    const user = useSelector((state) => state.auth.user)

    const API_URL = import.meta.env.VITE_API_URL
    const navigate = useNavigate()

    const getInitials = (name) => {
        if (!name || typeof name !== "string") return "U"
        const parts = name.trim().split(/\s+/)
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }

    const handleLogout = async () => {
        try {
            const response = await axios.post(`${API_URL}/users/auth/logout`)
            dispatch(logoutUser())
            toast.success(response.data.message || "Logged out successfully")
            navigate("/", { replace: true })
        } catch (error) {
            console.log(error)
        }
    }

    const navLinkClass = ({ isActive }) =>
        `px-3 py-2 rounded-full text-[13px] font-semibold transition-all duration-200 ${isActive
            ? "bg-emerald-900 text-white shadow-sm shadow-emerald-950/15"
            : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-900"
        }`

    const mobileLinkClass =
        "px-4 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-white hover:text-emerald-900 hover:shadow-sm transition"

    return (
        <>
            <header className="sticky top-0 z-50 border-b border-emerald-950/10 bg-white/90 shadow-[0_8px_24px_rgba(15,23,42,0.04)] backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-[76px]">
                        {/* Brand Logo */}
                        <Link to="/" className="flex items-center gap-2 shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-4">
                            <img src={mainLogo} alt="Padel Pulse" className="w-32 h-auto object-contain" />
                        </Link>

                        {/* Desktop Navigation Links */}
                        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1 rounded-full border border-stone-200/80 bg-stone-50/80 p-1">
                            <NavLink to="/" className={navLinkClass}>Home</NavLink>
                            <NavLink to="/about" className={navLinkClass}>About</NavLink>
                            {user?.role === "admin" && (
                                <NavLink to="/users" className={navLinkClass}>Users</NavLink>
                            )}
                            <NavLink to="/courts" className={navLinkClass}>Courts</NavLink>
                            <NavLink to="/tournaments" className={navLinkClass}>Tournaments</NavLink>
                            <NavLink to="/bookings" className={navLinkClass}>Bookings</NavLink>
                            <NavLink to="/shop" className={navLinkClass}>Shop</NavLink>
                        </nav>

                        {/* Right side: Auth Actions (Desktop) */}
                        <div className="hidden lg:flex items-center gap-2.5">
                            {user ? (
                                <>
                                    <button
                                        onClick={() => setIsProfileModalOpen(true)}
                                        className="flex items-center rounded-full bg-white hover:bg-emerald-50 border border-stone-200 hover:border-emerald-200 text-slate-800 shadow-sm transition cursor-pointer"
                                        title="View Profile"
                                    >
                                        {user?.imageUrl ? (
                                            <img
                                                src={user.imageUrl}
                                                alt={user?.name || "Profile"}
                                                className="w-7 h-7 rounded-full object-cover border border-stone-300"
                                            />
                                        ) : (
                                            <div className="w-7 h-7 rounded-full bg-emerald-900 text-white font-semibold text-xs flex items-center justify-center">
                                                {getInitials(user?.name)}
                                            </div>
                                        )}
                                    </button>
                                    <button
                                        onClick={handleLogout}
                                        className="rounded-full border border-stone-200 hover:border-rose-200 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 px-4 py-2 text-xs font-semibold transition cursor-pointer"
                                    >
                                        Sign out
                                    </button>
                                </>
                            ) : (
                                <div className="flex items-center gap-3">
                                    <Link
                                        to="/login"
                                        className="text-slate-700 hover:text-emerald-900 font-semibold text-sm px-3 py-2 transition"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        to="/register"
                                        className="bg-emerald-900 hover:bg-emerald-800 text-white px-5 py-2.5 rounded-full font-semibold text-sm shadow-md shadow-emerald-950/15 transition hover:-translate-y-0.5"
                                    >
                                        Get started
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Mobile Hamburger Button */}
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="lg:hidden p-2.5 rounded-xl text-slate-700 hover:text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 transition"
                            aria-label="Toggle navigation menu"
                            aria-expanded={isMobileMenuOpen}
                            aria-controls="mobile-navigation"
                        >
                            {isMobileMenuOpen ? (
                                <XIcon className="w-5 h-5" />
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu Dropdown */}
                {isMobileMenuOpen && (
                    <div id="mobile-navigation" className="lg:hidden border-t border-stone-100 bg-stone-50/95 px-4 pt-3 pb-5 shadow-lg shadow-slate-950/5 sm:px-6">
                        <nav aria-label="Mobile navigation" className="mx-auto flex max-w-7xl flex-col gap-1 rounded-2xl border border-stone-200/80 bg-white/70 p-2">
                            <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className={mobileLinkClass}>Home</Link>
                            <Link to="/courts" onClick={() => setIsMobileMenuOpen(false)} className={mobileLinkClass}>Courts</Link>
                            <Link to="/tournaments" onClick={() => setIsMobileMenuOpen(false)} className={mobileLinkClass}>Tournaments</Link>
                            <Link to="/about" onClick={() => setIsMobileMenuOpen(false)} className={mobileLinkClass}>About</Link>
                            {user?.role === "admin" && (
                                <Link to="/users" onClick={() => setIsMobileMenuOpen(false)} className={mobileLinkClass}>Users</Link>
                            )}
                            <Link to="/bookings" onClick={() => setIsMobileMenuOpen(false)} className={mobileLinkClass}>Bookings</Link>
                            <Link to="/shop" onClick={() => setIsMobileMenuOpen(false)} className={mobileLinkClass}>Shop</Link>
                        </nav>
                        <div className="mx-auto mt-3 flex max-w-7xl flex-col gap-2">
                            {user ? (
                                <>
                                    <button
                                        onClick={() => { setIsMobileMenuOpen(false); setIsProfileModalOpen(true) }}
                                        className="w-full flex items-center justify-center gap-2.5 py-3 bg-white hover:bg-emerald-50 border border-stone-200 rounded-xl text-slate-800 font-semibold text-sm shadow-sm transition"
                                    >
                                        {user?.imageUrl ? (
                                            <img
                                                src={user.imageUrl}
                                                alt={user?.name}
                                                className="w-6 h-6 rounded-full object-cover border border-stone-300"
                                            />
                                        ) : (
                                            <div className="w-6 h-6 rounded-full bg-emerald-900 text-white font-semibold text-[11px] flex items-center justify-center">
                                                {getInitials(user?.name)}
                                            </div>
                                        )}
                                        <span>My Profile ({user?.name || "User"})</span>
                                    </button>
                                    <button
                                        onClick={() => { setIsMobileMenuOpen(false); handleLogout() }}
                                        className="w-full text-center py-3 border border-stone-300 hover:border-rose-200 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-xl text-xs font-semibold transition"
                                    >
                                        Sign out
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="w-full text-center py-3 border border-stone-300 bg-white text-slate-800 rounded-xl text-sm font-semibold transition hover:border-emerald-300 hover:text-emerald-900"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        to="/register"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="w-full text-center py-3 bg-emerald-900 hover:bg-emerald-800 text-white rounded-xl text-sm font-semibold shadow-md shadow-emerald-950/10 transition"
                                    >
                                        Get started
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}

            </header>

            {user && <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} user={user} />}
        </>
    )
}
