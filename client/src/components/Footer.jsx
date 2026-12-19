import { Link } from "react-router"
import mainLogo from "../assets/mainLogo.png"

export default function Footer() {
    return (
        <footer className="bg-slate-950 text-slate-400 border-t border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {/* Brand Info */}
                    <div className="flex flex-col gap-4 md:col-span-1">
                        <Link to="/" className="w-fit">
                            <img src={mainLogo} alt="Padel Pulse" className="w-32 h-auto object-contain" />
                        </Link>
                        <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
                            Court bookings and tournaments for padel communities.
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div className="flex flex-col gap-2.5">
                        <h3 className="text-white font-semibold text-xs uppercase tracking-wider mb-1">Platform</h3>
                        <Link to="/courts" className="text-sm hover:text-white transition">Book a Court</Link>
                        <Link to="/tournaments" className="text-sm hover:text-white transition">Tournaments</Link>
                        <Link to="/bookings" className="text-sm hover:text-white transition">My Bookings</Link>
                        <Link to="/shop" className="text-sm hover:text-white transition">Pro Shop</Link>
                    </div>

                    {/* Support & Legal */}
                    <div className="flex flex-col gap-2.5">
                        <h3 className="text-white font-semibold text-xs uppercase tracking-wider mb-1">Company</h3>
                        <Link to="/about" className="text-sm hover:text-white transition">About Us</Link>
                        <Link to="/about#contact" className="text-sm hover:text-white transition">Contact Support</Link>
                    </div>

                </div>

                <hr className="border-slate-800/80 my-6" />

                <div className="text-xs text-slate-500">
                    <p>&copy; {new Date().getFullYear()} Padel Pulse</p>
                </div>
            </div>
        </footer>
    )
}
