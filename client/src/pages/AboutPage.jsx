import { useState } from "react"
import { Link } from "react-router"
import { Helmet } from "react-helmet-async"
import Header from "../components/Header"
import Footer from "../components/Footer"
import favIcon from "../assets/favIcon.jfif"
import aboutCommunityImg from "../assets/about_community.jpg"
import { BoltIcon, CheckCircleIcon, TrendingUpIcon, UsersIcon } from "../components/Icons"

export default function AboutPage() {
    const [contactFormSubmitted, setContactFormSubmitted] = useState(false)
    const [contactData, setContactData] = useState({ name: "", email: "", type: "player", message: "" })

    const handleContactSubmit = (e) => {
        e.preventDefault()
        setContactFormSubmitted(true)
        setTimeout(() => {
            setContactFormSubmitted(false)
            setContactData({ name: "", email: "", type: "player", message: "" })
        }, 3000)
    }

    const teamMembers = [
        {
            name: "Mateo Silva",
            role: "Co-Founder & CEO",
            bio: "Former semi-pro tennis player turned padel fanatic. Passionate about bringing world-class sports technology to local communities.",
            avatar: "MS",
            badge: "Product Vision"
        },
        {
            name: "Elena Rostova",
            role: "Head of Community & Tournaments",
            bio: "Official circuit director with 8+ years organizing national racquet tournaments. Champion of mixed doubles and grassroots clinics.",
            avatar: "ER",
            badge: "Events & Circuits"
        },
        {
            name: "David Chen",
            role: "Chief Technology Officer",
            bio: "Full-stack architect with a passion for ultra-fast, real-time booking engines and seamless split-payment flows.",
            avatar: "DC",
            badge: "Engineering"
        }
    ]

    const milestones = [
        {
            year: "2024",
            title: "The Problem & The Prototype",
            description: "Frustrated by disorganized WhatsApp groups and endless phone calls to reserve courts, our founders built the first Padel Pulse booking prototype in a garage."
        },
        {
            year: "2025",
            title: "City Expansion & Automated Split-Pay",
            description: "Partnered with our first 20 premier venues. Introduced 4-way automated split payments, eliminating the need to chase teammates for cash."
        },
        {
            year: "2026",
            title: "The Pulse Circuit & Beyond",
            description: "Launched the official Pulse Tournament circuit, integrated real-time match scoring, and expanded to over 50 verified courts across multiple cities."
        }
    ]

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-gray-900 font-sans">
            <Helmet>
                <title>Padel Pulse | About Our Mission & Community</title>
                <link rel="icon" href={`${favIcon}?v=1`} />
            </Helmet>

            <Header />

            {/* Hero Section */}
            <section className="bg-slate-950 text-white border-b border-slate-800 pt-16 pb-24 md:pt-20 md:pb-28">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center">
                    <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-4">
                        About Padel Pulse
                    </span>

                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12] max-w-4xl">
                        Built for modern padel clubs and competitive communities.
                    </h1>

                    <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed mt-6">
                        We remove the friction from court reservations, tournament organization, and club coordination so players spend more time on court.
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
                        <Link
                            to="/courts"
                            className="px-6 py-3 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white font-semibold text-sm transition"
                        >
                            Explore Courts
                        </Link>
                        <a
                            href="#our-story"
                            className="px-6 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition"
                        >
                            Read Our Story
                        </a>
                    </div>
                </div>
            </section>

            {/* Core Metrics Ribbon */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
                <div className="bg-white rounded-2xl shadow-xl border border-gray-200/80 p-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                    <div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-emerald-700">50+</div>
                        <div className="text-xs sm:text-sm text-gray-500 font-semibold mt-1">Partner Venues</div>
                    </div>
                    <div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-emerald-700">12k+</div>
                        <div className="text-xs sm:text-sm text-gray-500 font-semibold mt-1">Matches Booked</div>
                    </div>
                    <div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-emerald-700">4,500+</div>
                        <div className="text-xs sm:text-sm text-gray-500 font-semibold mt-1">Active Players</div>
                    </div>
                    <div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-emerald-700">98%</div>
                        <div className="text-xs sm:text-sm text-gray-500 font-semibold mt-1">Player Satisfaction</div>
                    </div>
                </div>
            </section>

            {/* Our Story & Community Image Section */}
            <section id="our-story" className="py-20 bg-slate-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        
                        {/* Visual Image */}
                        <div className="lg:col-span-6 relative">
                            <div className="rounded-2xl overflow-hidden shadow-2xl border border-gray-200 group">
                                <img
                                    src={aboutCommunityImg}
                                    alt="Padel Community Players"
                                    className="w-full h-[420px] object-cover object-center group-hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                            <div className="absolute -bottom-6 -right-6 hidden sm:block bg-slate-900 text-white p-5 rounded-2xl shadow-xl border border-slate-700 max-w-xs">
                                <p className="text-xs text-emerald-400 font-bold uppercase tracking-wider">Our Community</p>
                                <p className="text-sm font-semibold mt-1 text-gray-200">
                                    "Padel is 50% fierce rallies and 50% post-match socializing on the terrace."
                                </p>
                            </div>
                        </div>

                        {/* Story Content */}
                        <div className="lg:col-span-6 flex flex-col gap-6">
                            <span className="text-emerald-700 font-bold text-xs sm:text-sm tracking-widest uppercase">The Genesis</span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight">
                                Built by Passionate Players, for Every Level of the Game
                            </h2>
                            <p className="text-gray-600 text-base leading-relaxed">
                                Padel is taking the sporting world by storm—and for good reason. It is fast, dynamic, intensely fun, and uniquely social. But the booking experience was stuck in the past: messy message threads, no live court visibility, and clumsy cash splitting.
                            </p>
                            <p className="text-slate-600 text-base leading-relaxed">
                                We created <strong className="text-slate-900">Padel Pulse</strong> to eliminate that friction. Whether reserving an indoor court on a lunch break or competing in a weekend open, your time stays focused on the match.
                            </p>

                            <div className="grid grid-cols-2 gap-4 pt-2">
                                <div className="p-4 bg-white rounded-xl border border-stone-200">
                                    <div className="font-semibold text-slate-900 text-sm mb-1 flex items-center gap-2">
                                        <BoltIcon className="w-4 h-4 text-emerald-800" />
                                        <span>Instant Access</span>
                                    </div>
                                    <p className="text-xs text-slate-500">Real-time schedule sync with venue booking desks.</p>
                                </div>
                                <div className="p-4 bg-white rounded-xl border border-stone-200">
                                    <div className="font-semibold text-slate-900 text-sm mb-1 flex items-center gap-2">
                                        <UsersIcon className="w-4 h-4 text-emerald-800" />
                                        <span>Roster Invites</span>
                                    </div>
                                    <p className="text-xs text-slate-500">Confirm teammates cleanly before locking in tournament entry.</p>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </section>

            {/* Core Values Section */}
            <section className="py-20 bg-white border-t border-stone-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-emerald-800 font-semibold text-xs tracking-widest uppercase">What Drives Us</span>
                        <h2 className="text-3xl font-bold text-slate-900 mt-2">Our Guiding Pillars</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 flex flex-col gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center">
                                <CheckCircleIcon className="w-5 h-5" />
                            </div>
                            <h3 className="font-semibold text-base text-slate-900">Accessibility</h3>
                            <p className="text-slate-600 text-sm leading-relaxed">
                                Everyone belongs on the court, from first-time players to national circuit competitors.
                            </p>
                        </div>

                        <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 flex flex-col gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center">
                                <BoltIcon className="w-5 h-5" />
                            </div>
                            <h3 className="font-semibold text-base text-slate-900">Zero Friction</h3>
                            <p className="text-slate-600 text-sm leading-relaxed">
                                Reliable scheduling software with instant confirmations and transparent PKR pricing.
                            </p>
                        </div>

                        <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 flex flex-col gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center">
                                <UsersIcon className="w-5 h-5" />
                            </div>
                            <h3 className="font-semibold text-base text-slate-900">Community Bond</h3>
                            <p className="text-slate-600 text-sm leading-relaxed">
                                Cultivating sportsmanship, structured leagues, and lasting club connections.
                            </p>
                        </div>

                        <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 flex flex-col gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center">
                                <TrendingUpIcon className="w-5 h-5" />
                            </div>
                            <h3 className="font-semibold text-base text-slate-900">Club Empowerment</h3>
                            <p className="text-slate-600 text-sm leading-relaxed">
                                Giving venue operators real-time visibility over courts, bookings, and events.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Milestones Timeline */}
            <section className="py-20 bg-slate-900 text-white">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    
                    <div className="text-center mb-16">
                        <span className="text-emerald-400 font-bold text-xs sm:text-sm tracking-widest uppercase">The Growth</span>
                        <h2 className="text-3xl font-extrabold text-white mt-2">How Far We Have Come</h2>
                    </div>

                    <div className="relative border-l-2 border-slate-700 ml-4 md:ml-32 pl-8 flex flex-col gap-12">
                        {milestones.map((m, idx) => (
                            <div key={idx} className="relative">
                                {/* Dot on timeline */}
                                <div className="absolute -left-[41px] top-1 w-5 h-5 rounded-full bg-emerald-500 border-4 border-slate-900 shadow" />
                                
                                <span className="text-emerald-400 font-mono text-sm font-bold tracking-wider">{m.year}</span>
                                <h3 className="text-xl font-bold text-white mt-1 mb-2">{m.title}</h3>
                                <p className="text-gray-300 text-sm leading-relaxed max-w-xl">{m.description}</p>
                            </div>
                        ))}
                    </div>

                </div>
            </section>

            {/* Team Section */}
            <section className="py-20 bg-slate-50 border-t border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <span className="text-emerald-700 font-bold text-xs sm:text-sm tracking-widest uppercase">The People Behind the Pulse</span>
                        <h2 className="text-3xl font-extrabold text-gray-900 mt-2">Meet Our Team</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                        {teamMembers.map((member, i) => (
                            <div key={i} className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm flex flex-col items-center text-center">
                                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-600 to-green-400 text-white font-extrabold text-2xl flex items-center justify-center shadow-md mb-4">
                                    {member.avatar}
                                </div>
                                <span className="bg-emerald-50 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold mb-2">
                                    {member.badge}
                                </span>
                                <h3 className="font-bold text-lg text-gray-900">{member.name}</h3>
                                <p className="text-xs text-gray-500 font-semibold mb-3">{member.role}</p>
                                <p className="text-xs text-gray-600 leading-relaxed">{member.bio}</p>
                            </div>
                        ))}
                    </div>

                </div>
            </section>

            {/* Contact & Partner Form Section */}
            <section className="py-20 bg-white border-t border-gray-200">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    
                    <div className="text-center mb-12">
                        <span className="text-emerald-700 font-bold text-xs sm:text-sm tracking-widest uppercase">Get in Touch</span>
                        <h2 className="text-3xl font-extrabold text-gray-900 mt-2">Partner with Padel Pulse</h2>
                        <p className="text-gray-500 text-sm mt-2">Are you a court owner, tournament organizer, or player? We would love to hear from you.</p>
                    </div>

                    <div className="bg-slate-50 border border-gray-200 rounded-2xl p-8 shadow-sm">
                        {contactFormSubmitted ? (
                            <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-6 rounded-xl text-center">
                                <h4 className="font-bold text-lg mb-1">Message Sent Successfully!</h4>
                                <p className="text-sm text-emerald-700">Thanks for reaching out! Our team will respond within 24 hours.</p>
                            </div>
                        ) : (
                            <form onSubmit={handleContactSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div>
                                    <label className="text-xs font-bold text-gray-700 block mb-1">Your Name</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Alex Mercer"
                                        value={contactData.name}
                                        onChange={(e) => setContactData({ ...contactData, name: e.target.value })}
                                        className="w-full bg-white border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-bold text-gray-700 block mb-1">Your Email</label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="alex@example.com"
                                        value={contactData.email}
                                        onChange={(e) => setContactData({ ...contactData, email: e.target.value })}
                                        className="w-full bg-white border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="text-xs font-bold text-gray-700 block mb-1">I am contacting as a...</label>
                                    <select
                                        value={contactData.type}
                                        onChange={(e) => setContactData({ ...contactData, type: e.target.value })}
                                        className="w-full bg-white border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    >
                                        <option value="player">Passionate Player</option>
                                        <option value="venue">Padel Club / Venue Owner</option>
                                        <option value="coach">Certified Coach</option>
                                        <option value="sponsor">Sponsor / Brand Partner</option>
                                    </select>
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="text-xs font-bold text-gray-700 block mb-1">Your Message</label>
                                    <textarea
                                        rows={4}
                                        required
                                        placeholder="Tell us how we can collaborate or assist you..."
                                        value={contactData.message}
                                        onChange={(e) => setContactData({ ...contactData, message: e.target.value })}
                                        className="w-full bg-white border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <button
                                        type="submit"
                                        className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3.5 rounded-xl text-sm transition shadow-md"
                                    >
                                        Send Message & Inquiry
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                </div>
            </section>

            <Footer />
        </div>
    )
}
