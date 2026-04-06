import { ChefHat, Instagram, Phone, Mail, MapPin } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-[#3C4A3E] text-[#F3EFEA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <ChefHat className="w-6 h-6 text-[#D35D47]" />
              <span className="text-lg font-bold tracking-tight" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                Ghar Ka Khana
              </span>
            </div>
            <p className="text-sm text-[#E6E2D8]/80 leading-relaxed">
              Authentic Andhra home-cooked tiffins, lunch & dinner from our family kitchen in Guntur & Krishna districts. Made with love, delivered to your door.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs tracking-[0.2em] uppercase font-bold text-[#D35D47] mb-4">Quick Links</h4>
            <div className="flex flex-col gap-2">
              <Link to="/" className="text-sm text-[#E6E2D8]/80 hover:text-white transition-colors">Home</Link>
              <Link to="/menu" className="text-sm text-[#E6E2D8]/80 hover:text-white transition-colors">Menu</Link>
              <Link to="/cart" className="text-sm text-[#E6E2D8]/80 hover:text-white transition-colors">Cart</Link>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs tracking-[0.2em] uppercase font-bold text-[#D35D47] mb-4">Contact Us</h4>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm text-[#E6E2D8]/80">
                <Phone className="w-4 h-4 flex-shrink-0" />
                <span>+91 98765 43210</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-[#E6E2D8]/80">
                <Mail className="w-4 h-4 flex-shrink-0" />
                <span>hello@gharkakhana.in</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-[#E6E2D8]/80">
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span>Guntur & Krishna Districts, Andhra Pradesh</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E6E2D8]/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#E6E2D8]/50">&copy; 2026 Ghar Ka Khana. Made with love.</p>
          <div className="flex items-center gap-4">
            <a href="#" className="text-[#E6E2D8]/50 hover:text-[#D35D47] transition-colors">
              <Instagram className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
