import { useState } from "react"
import { Link } from "react-router"
import { Helmet } from "react-helmet-async"
import { useSelector } from "react-redux"
import { useQuery } from "@tanstack/react-query"
import Header from "../components/Header"
import Footer from "../components/Footer"
import CourtModal from "../components/CourtModal"
import favIcon from "../assets/favIcon.jfif"
import heroCourtImg from "../assets/hero2.png"
import { getAllCourts } from "../services/courtService"
import { ArrowRightIcon, ClockIcon } from "../components/Icons"

export default function LandingPage() {
    const user = useSelector((state) => state.auth.user)
    const isLoggedIn = Boolean(user?.id)
    const firstName = user?.name?.trim().split(/\s+/)[0] || ""

    // State for interactive hero court filter preview
    const [selectedLocation, setSelectedLocation] = useState("all")
    const [selectedTime, setSelectedTime] = useState("evening")
    const [openFaq, setOpenFaq] = useState(null)
    const [isCourtModal, setIsCourtModal] = useState(false)

    const { data: courtsData, isLoading: courtsLoading } = useQuery({
        queryKey: ["courts"],
        queryFn: getAllCourts
    })

    const courts = Array.isArray(courtsData) ? courtsData : (courtsData?.data || [])

    const toggleFaq = (index) => {
        setOpenFaq(openFaq === index ? null : index)
    }

    const faqs = [
        {
            question: "How do court reservations work?",
            answer: "Select your preferred club, choose an available 60 or 90-minute slot, and confirm instantly. You'll receive a digital booking pass with a QR code for seamless venue entry."
        },
        {
            question: "Can I rent rackets and balls at the venue?",
            answer: "Yes! Most of our partnered clubs provide premium racket rentals (Babolat, Bullpadel, Nox) and brand new pressurized balls at the reception counter."
        },
        {
            question: "How does player matchmaking work?",
            answer: "Our matchmaking engine pairs you with players of your skill bracket (from beginner 1.0 to advanced competitive 5.5). You can join public open matches or organize private tournaments with friends."
        },
        {
            question: "Can club owners list their courts on Padel Pulse?",
            answer: "Absolutely! We offer venue management tools including real-time court scheduling, admin dashboards, revenue reporting, and automated member management."
        }
    ]

    return (
        <div className="min-h-screen flex flex-col bg-[#F8F9F8] text-slate-900 font-sans">
            <Helmet>
                <title>Padel Pulse | Court Reservations &amp; Tournaments</title>
                <link rel="icon" href={`${favIcon}?v=1`} />
            </Helmet>

            {/* Global Header */}
            <Header />

            {/* Hero Section */}
            <section className={`text-white border-b border-slate-800 pt-14 pb-24 md:pt-20 md:pb-28 ${
                isLoggedIn
                    ? "bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-900"
                    : "bg-slate-950"
            }`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        {/* Hero Text Content */}
                        <div className="lg:col-span-7 flex flex-col items-start gap-5 text-left">
                            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                                {isLoggedIn
                                    ? `Welcome back${firstName ? `, ${firstName}` : ""}!`
                                    : "Welcome to Padel Pulse!"}
                            </span>

                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
                                {isLoggedIn
                                    ? "Your next padel match starts here."
                                    : "Reserve premier padel courts in seconds."}
                            </h1>

                            <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
                                {isLoggedIn
                                    ? "Find an open court, pick a tournament, or check your upcoming bookings—all in one place."
                                    : "Book indoor and outdoor arenas with live slot availability, organize sanctioned doubles tournaments, and manage match schedules effortlessly."}
                            </p>

                            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto pt-2">
                                <Link
                                    to={isLoggedIn ? "/courts" : "/login"}
                                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white font-semibold text-sm transition text-center inline-flex items-center justify-center gap-2"
                                >
                                    <span>{isLoggedIn ? "Book a Court" : "Find & Book Courts"}</span>
                                    <ArrowRightIcon className="w-4 h-4" />
                                </Link>

                                <Link
                                    to={isLoggedIn ? "/bookings" : "/login"}
                                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition text-center"
                                >
                                    {isLoggedIn ? "View My Bookings" : "Sign In to Account"}
                                </Link>
                            </div>
                        </div>

                        {/* Hero Visual Card */}
                        <div className="lg:col-span-5">
                            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
                                <img
                                    src={heroCourtImg}
                                    alt="Padel Court Arena"
                                    className="w-full h-80 sm:h-96 object-cover object-center"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />

                                <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/85 backdrop-blur-sm border border-slate-700 text-xs font-medium text-emerald-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    <span>Available Today</span>
                                </div>

                                <div className="absolute bottom-4 left-4 right-4 bg-slate-950/90 backdrop-blur-sm border border-slate-800 rounded-lg p-4 flex flex-col gap-2">
                                    <div className="flex justify-between items-start gap-2">
                                        <div>
                                            <h3 className="text-white font-semibold text-base">Center Court Arena</h3>
                                            <p className="text-slate-400 text-xs">Panoramic WPT Glass • Indoor Blue Turf</p>
                                        </div>
                                        <span className="text-emerald-400 font-semibold text-sm tabular-nums">PKR 3,500/hr</span>
                                    </div>
                                    <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-xs text-slate-300">
                                        <span className="flex items-center gap-1.5">
                                            <ClockIcon className="w-3.5 h-3.5 text-emerald-400" />
                                            <span>Next Slot: 6:00 PM</span>
                                        </span>
                                        <Link to={isLoggedIn ? "/courts" : "/login"} className="text-emerald-400 font-semibold hover:underline">
                                            Reserve Now &rarr;
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Quick Search & Filter Bar Section */}
            <section className="relative -mt-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 z-20">
                <div className="bg-white rounded-2xl shadow-xl border border-gray-200/80 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">

                    {/* Location select */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Venue Location</label>
                        <select
                            value={selectedLocation}
                            onChange={(e) => setSelectedLocation(e.target.value)}
                            className="bg-gray-50 border border-gray-300 rounded-lg p-2.5 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            <option value="all">All Cities & Venues</option>
                            <option value="downtown">Downtown Sports Hub</option>
                            <option value="coastal">Coastal Padel Resort</option>
                            <option value="northside">Northside Arena</option>
                        </select>
                    </div>

                    {/* Court Type */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Court Type</label>
                        <select className="bg-gray-50 border border-gray-300 rounded-lg p-2.5 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500">
                            <option>Indoor Climate-Controlled</option>
                            <option>Outdoor Panoramic</option>
                            <option>Covered Rooftop</option>
                        </select>
                    </div>

                    {/* Preferred Time */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Time of Day</label>
                        <select
                            value={selectedTime}
                            onChange={(e) => setSelectedTime(e.target.value)}
                            className="bg-gray-50 border border-gray-300 rounded-lg p-2.5 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            <option value="morning">Morning (7 AM - 12 PM)</option>
                            <option value="afternoon">Afternoon (12 PM - 5 PM)</option>
                            <option value="evening">Prime Evening (5 PM - 11 PM)</option>
                        </select>
                    </div>

                    {/* Search CTA button */}
                    <div className="flex flex-col justify-end pt-1 sm:pt-0">
                        <Link
                            to={isLoggedIn ? "/courts" : "/login"}
                            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-3 px-4 rounded-lg text-center text-sm shadow-md transition flex items-center justify-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <span>{isLoggedIn ? "Browse Courts" : "Sign In to Check"}</span>
                        </Link>
                    </div>

                </div>
            </section>

            {/* Core Features Section */}
            <section className="py-20 bg-slate-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <span className="text-emerald-700 font-bold text-xs sm:text-sm tracking-widest uppercase">Engineered for Players</span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-2">
                            Everything You Need to Dominate the Court
                        </h2>
                        <p className="text-gray-600 text-base mt-4">
                            From instant bookings to tournament brackets, Padel Pulse connects courts and enthusiasts in one frictionless platform.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

                        {/* Feature 1 */}
                        <div className="bg-white p-7 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition group">
                            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-5 group-hover:bg-emerald-700 group-hover:text-white transition">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <h3 className="font-bold text-lg text-gray-900 mb-2">Instant Reservations</h3>
                            <p className="text-gray-600 text-sm leading-relaxed">
                                Live court schedules updated in real time. Reserve your court in under 30 seconds with 0 waiting time.
                            </p>
                        </div>

                        {/* Feature 2 */}
                        <div className="bg-white p-7 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition group">
                            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center mb-5 group-hover:bg-blue-700 group-hover:text-white transition">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <h3 className="font-bold text-lg text-gray-900 mb-2">Matchmaking & Community</h3>
                            <p className="text-gray-600 text-sm leading-relaxed">
                                Short of players? Open your match to the community and find players matching your exact rating and style.
                            </p>
                        </div>

                        {/* Feature 3 */}
                        <div className="bg-white p-7 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition group">
                            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center mb-5 group-hover:bg-amber-600 group-hover:text-white transition">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                </svg>
                            </div>
                            <h3 className="font-bold text-lg text-gray-900 mb-2">Ranked Tournaments</h3>
                            <p className="text-gray-600 text-sm leading-relaxed">
                                Compete in weekend tournaments and amateur leagues. Track live scores, brackets, and climb the club leaderboards.
                            </p>
                        </div>

                        {/* Feature 4 */}
                        <div className="bg-white p-7 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition group">
                            <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center mb-5 group-hover:bg-purple-700 group-hover:text-white transition">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <h3 className="font-bold text-lg text-gray-900 mb-2">Split-Bill Payments</h3>
                            <p className="text-gray-600 text-sm leading-relaxed">
                                No more chasing teammates for cash. Split the court fee easily among all 4 players with automated checkout links.
                            </p>
                        </div>

                    </div>
                </div>
            </section>

            {/* Featured Courts Showcase */}
            <section className="py-20 bg-white border-t border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-4">
                        <div>
                            <span className="text-emerald-700 font-bold text-xs sm:text-sm tracking-widest uppercase">Featured Venues</span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-2">
                                Top-Rated Padel Courts
                            </h2>
                            <p className="text-gray-600 text-base mt-2">Hand-picked premium arenas with panoramic glass and competition-grade turf.</p>
                        </div>
                        <div className="flex items-center gap-3">
                            {user?.role === "admin" && (
                                <button
                                    onClick={() => setIsCourtModal(true)}
                                    className="bg-emerald-700 text-white px-5 py-2.5 rounded-full font-semibold text-sm hover:bg-emerald-800 transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                    <span>+</span> Add new court
                                </button>
                            )}
                            <Link to="/courts" className="text-emerald-700 font-bold text-sm hover:text-emerald-800 flex items-center gap-1">
                                <span>Browse All Venues</span>
                                <span>&rarr;</span>
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {courtsLoading ? (
                            Array.from({ length: 3 }).map((_, idx) => (
                                <div key={idx} className="bg-slate-50 rounded-2xl h-80 animate-pulse border border-gray-200" />
                            ))
                        ) : courts.length === 0 ? (
                            <div className="col-span-full py-12 text-center text-gray-500 bg-slate-50 rounded-2xl border border-gray-200">
                                <p className="font-semibold text-base text-gray-700">No courts listed yet.</p>
                                <p className="text-xs text-gray-500 mt-1">Check back soon or create one from the Admin portal.</p>
                            </div>
                        ) : (
                            courts.slice(0, 3).map((court) => (
                                <div key={court.id} className="bg-slate-50 rounded-2xl overflow-hidden border border-gray-200/90 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col group">

                                    {/* Court Image with badge */}
                                    <div className="relative h-56 overflow-hidden">
                                        <img
                                            src={court.image_url || heroCourtImg}
                                            alt={court.name}
                                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                                        />
                                        <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-semibold text-emerald-400">
                                            {(court.environment || court.type || "Indoor Panoramic").toUpperCase()}
                                        </div>
                                        <div className="absolute top-3 right-3 bg-emerald-700 text-white px-2.5 py-1 rounded-full text-xs font-bold shadow">
                                            {court.status || "Available Now"}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                </div>
            </section>

            {/* How It Works Section */}
            <section className="py-20 bg-slate-900 text-white relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.1),transparent_40%)]" />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-emerald-400 font-bold text-xs sm:text-sm tracking-widest uppercase">Simple & Frictionless</span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
                            How Padel Pulse Works
                        </h2>
                        <p className="text-gray-400 text-base mt-3">From downloading the app to smashing game point in 3 easy steps.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">

                        {/* Step 1 */}
                        <div className="bg-slate-800/60 border border-slate-700/70 p-8 rounded-2xl flex flex-col items-center text-center relative">
                            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-extrabold text-xl flex items-center justify-center mb-6">
                                01
                            </div>
                            <h3 className="font-bold text-xl text-white mb-3">Choose Your Arena</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Filter by location, indoor climate control, or outdoor sunset view. Review real-time slot availability.
                            </p>
                        </div>

                        {/* Step 2 */}
                        <div className="bg-slate-800/60 border border-slate-700/70 p-8 rounded-2xl flex flex-col items-center text-center relative">
                            <div className="w-14 h-14 rounded-2xl bg-teal-500/20 text-teal-300 border border-teal-500/40 font-extrabold text-xl flex items-center justify-center mb-6">
                                02
                            </div>
                            <h3 className="font-bold text-xl text-white mb-3">Reserve & Invite Friends</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Lock in your slot with secure payment. Split the court cost instantly with your doubles partner and rivals.
                            </p>
                        </div>

                        {/* Step 3 */}
                        <div className="bg-slate-800/60 border border-slate-700/70 p-8 rounded-2xl flex flex-col items-center text-center relative">
                            <div className="w-14 h-14 rounded-2xl bg-green-500/20 text-green-400 border border-green-500/40 font-extrabold text-xl flex items-center justify-center mb-6">
                                03
                            </div>
                            <h3 className="font-bold text-xl text-white mb-3">Check-In & Play</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Scan your digital pass at the court reception, grab your reserved equipment, and enjoy the match.
                            </p>
                        </div>

                    </div>
                </div>
            </section>

            {/* Testimonials / Social Proof Section */}
            <section className="py-20 bg-slate-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-emerald-700 font-bold text-xs sm:text-sm tracking-widest uppercase">Community Love</span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-2">
                            Trusted by Padel Enthusiasts
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

                        <div className="bg-white p-7 rounded-2xl border border-gray-200/80 shadow-sm flex flex-col justify-between">
                            <p className="text-gray-700 text-sm leading-relaxed italic mb-6">
                                "Booking padel courts used to take endless phone calls and WhatsApp groups. With Padel Pulse, I can book an indoor court in 15 seconds after work. Game changer!"
                            </p>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-sm">
                                    MR
                                </div>
                                <div>
                                    <div className="font-bold text-sm text-gray-900">Marcus Rodriguez</div>
                                    <div className="text-xs text-gray-500">Club Level 4.0 Player</div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-7 rounded-2xl border border-gray-200/80 shadow-sm flex flex-col justify-between">
                            <p className="text-gray-700 text-sm leading-relaxed italic mb-6">
                                "The tournament organization and split-payment features are second to none. We hosted our 32-pair weekend open through Padel Pulse with zero hiccups."
                            </p>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-sm">
                                    SK
                                </div>
                                <div>
                                    <div className="font-bold text-sm text-gray-900">Sofia Karr</div>
                                    <div className="text-xs text-gray-500">Tournament Director</div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-7 rounded-2xl border border-gray-200/80 shadow-sm flex flex-col justify-between">
                            <p className="text-gray-700 text-sm leading-relaxed italic mb-6">
                                "I moved to a new city and didn't have anyone to play padel with. The matchmaking tool helped me find three amazing partners in my first week."
                            </p>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-sm">
                                    AL
                                </div>
                                <div>
                                    <div className="font-bold text-sm text-gray-900">Alexandre Laurent</div>
                                    <div className="text-xs text-gray-500">Amateur Doubles Player</div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </section>

            {/* FAQ Accordion Section */}
            <section className="py-20 bg-white border-t border-gray-200">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

                    <div className="text-center mb-12">
                        <span className="text-emerald-700 font-bold text-xs sm:text-sm tracking-widest uppercase">Got Questions?</span>
                        <h2 className="text-3xl font-extrabold text-gray-900 mt-2">Frequently Asked Questions</h2>
                    </div>

                    <div className="flex flex-col gap-4">
                        {faqs.map((faq, index) => (
                            <div key={index} className="border border-gray-200 rounded-xl overflow-hidden transition">
                                <button
                                    onClick={() => toggleFaq(index)}
                                    className="w-full p-5 text-left font-semibold text-gray-900 flex justify-between items-center bg-slate-50 hover:bg-slate-100 transition"
                                >
                                    <span>{faq.question}</span>
                                    <span className="text-emerald-700 font-bold text-xl">
                                        {openFaq === index ? "−" : "+"}
                                    </span>
                                </button>
                                {openFaq === index && (
                                    <div className="p-5 text-gray-600 text-sm bg-white border-t border-gray-100 leading-relaxed">
                                        {faq.answer}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                </div>
            </section>

            {/* High-Impact CTA Banner */}
            <section className="py-16 bg-slate-950 text-white border-t border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-5">
                    <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                        {isLoggedIn ? "Your next match awaits" : "Get Started"}
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-2xl">
                        {isLoggedIn ? "Ready to step back on court?" : "Ready to step on the court?"}
                    </h2>
                    <p className="text-slate-300 text-base max-w-xl">
                        {isLoggedIn
                            ? "Book your next session or review the details of your upcoming games."
                            : "Join club players reserving courts and competing weekly on Padel Pulse."}
                    </p>
                    <div className="flex flex-wrap justify-center gap-3 pt-2">
                        {isLoggedIn ? (
                            <>
                                <Link
                                    to="/courts"
                                    className="px-7 py-3 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white font-semibold text-sm transition"
                                >
                                    Book a Court
                                </Link>
                                <Link
                                    to="/bookings"
                                    className="px-7 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition"
                                >
                                    View My Bookings
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/register"
                                    className="px-7 py-3 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white font-semibold text-sm transition"
                                >
                                    Create Account
                                </Link>
                                <Link
                                    to="/login"
                                    className="px-7 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition"
                                >
                                    Sign In
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </section>

            {/* Admin Court Creation Modal */}
            <CourtModal
                isOpen={isCourtModal}
                onClose={() => setIsCourtModal(false)}
            />

            {/* Global Footer */}
            <Footer />
        </div>
    )
}
