import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { ShoppingCart, User, LogOut, ChefHat, LayoutDashboard, Menu, X } from "lucide-react";
import { Button } from "../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { useState } from "react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#FAF9F6]/80 border-b border-[#E6E2D8] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group" data-testid="nav-logo">
            <ChefHat className="w-7 h-7 text-[#D35D47] transition-transform duration-300 group-hover:rotate-12" />
            <span className="text-xl font-bold text-[#3C4A3E] tracking-tight" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
              Ghar Ka Khana
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" data-testid="nav-home" className="text-sm font-medium text-[#8C7A6B] hover:text-[#D35D47] transition-colors duration-200">
              Home
            </Link>
            <Link to="/menu" data-testid="nav-menu" className="text-sm font-medium text-[#8C7A6B] hover:text-[#D35D47] transition-colors duration-200">
              Menu
            </Link>
            {user && user.role === "customer" && (
              <Link to="/my-orders" data-testid="nav-my-orders" className="text-sm font-medium text-[#8C7A6B] hover:text-[#D35D47] transition-colors duration-200">
                My Orders
              </Link>
            )}
            {user && user.role === "admin" && (
              <Link to="/admin" data-testid="nav-admin" className="text-sm font-medium text-[#8C7A6B] hover:text-[#D35D47] transition-colors duration-200">
                Dashboard
              </Link>
            )}
            {user && user.role === "delivery" && (
              <Link to="/delivery" data-testid="nav-delivery" className="text-sm font-medium text-[#8C7A6B] hover:text-[#D35D47] transition-colors duration-200">
                My Deliveries
              </Link>
            )}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <Link to="/cart" data-testid="nav-cart" className="relative p-2 rounded-xl hover:bg-[#F3EFEA] transition-colors duration-200">
              <ShoppingCart className="w-5 h-5 text-[#3C4A3E]" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#D35D47] text-white text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button data-testid="nav-user-menu" variant="ghost" className="rounded-xl px-3 py-2 hover:bg-[#F3EFEA]">
                    <User className="w-4 h-4 mr-2 text-[#D35D47]" />
                    <span className="text-sm font-medium text-[#3C4A3E] hidden sm:inline">{user.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 rounded-xl border-[#E6E2D8] bg-[#FDFBF7]">
                  <div className="px-3 py-2">
                    <p className="text-xs text-[#8C7A6B]">{user.email}</p>
                    <p className="text-xs font-semibold text-[#D35D47] uppercase tracking-wider">{user.role}</p>
                  </div>
                  <DropdownMenuSeparator className="bg-[#E6E2D8]" />
                  {user.role === "admin" && (
                    <DropdownMenuItem data-testid="dropdown-admin" onClick={() => navigate("/admin")} className="cursor-pointer">
                      <LayoutDashboard className="w-4 h-4 mr-2" />Dashboard
                    </DropdownMenuItem>
                  )}
                  {user.role === "customer" && (
                    <DropdownMenuItem data-testid="dropdown-orders" onClick={() => navigate("/my-orders")} className="cursor-pointer">
                      <LayoutDashboard className="w-4 h-4 mr-2" />My Orders
                    </DropdownMenuItem>
                  )}
                  {user.role === "delivery" && (
                    <DropdownMenuItem data-testid="dropdown-deliveries" onClick={() => navigate("/delivery")} className="cursor-pointer">
                      <LayoutDashboard className="w-4 h-4 mr-2" />My Deliveries
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator className="bg-[#E6E2D8]" />
                  <DropdownMenuItem data-testid="dropdown-logout" onClick={handleLogout} className="cursor-pointer text-[#C2412A]">
                    <LogOut className="w-4 h-4 mr-2" />Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button data-testid="nav-login" variant="ghost" className="rounded-xl text-sm text-[#3C4A3E] hover:bg-[#F3EFEA]" onClick={() => navigate("/login")}>
                  Sign In
                </Button>
                <Button data-testid="nav-register" className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white text-sm font-semibold" onClick={() => navigate("/register")}>
                  Sign Up
                </Button>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              data-testid="nav-mobile-toggle"
              className="md:hidden p-2 rounded-xl hover:bg-[#F3EFEA]"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <div className="md:hidden pb-4 border-t border-[#E6E2D8] pt-3 animate-slide-in">
            <div className="flex flex-col gap-2">
              <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl text-sm font-medium text-[#3C4A3E] hover:bg-[#F3EFEA]">Home</Link>
              <Link to="/menu" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl text-sm font-medium text-[#3C4A3E] hover:bg-[#F3EFEA]">Menu</Link>
              {user && user.role === "customer" && (
                <Link to="/my-orders" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl text-sm font-medium text-[#3C4A3E] hover:bg-[#F3EFEA]">My Orders</Link>
              )}
              {user && user.role === "admin" && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl text-sm font-medium text-[#3C4A3E] hover:bg-[#F3EFEA]">Dashboard</Link>
              )}
              {user && user.role === "delivery" && (
                <Link to="/delivery" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl text-sm font-medium text-[#3C4A3E] hover:bg-[#F3EFEA]">My Deliveries</Link>
              )}
              {!user && (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl text-sm font-medium text-[#3C4A3E] hover:bg-[#F3EFEA]">Sign In</Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-xl text-sm font-medium text-[#D35D47] hover:bg-[#F3EFEA]">Sign Up</Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
