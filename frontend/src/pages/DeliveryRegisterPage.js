import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { ChefHat, Eye, EyeOff, Truck } from "lucide-react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DeliveryRegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [vehicleType, setVehicleType] = useState("bike");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (!phone.trim()) {
      setError("Phone number is required for delivery partners");
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API}/auth/register-delivery`, {
        name, email, password, phone, vehicle_type: vehicleType
      }, { withCredentials: true });
      navigate("/delivery");
      window.location.reload();
    } catch (e) {
      const detail = e.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in-up">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <ChefHat className="w-8 h-8 text-[#D35D47]" />
            <span className="text-2xl font-bold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Ghar Ka Khana</span>
          </Link>
          <div className="flex items-center justify-center gap-2 mb-3">
            <Truck className="w-6 h-6 text-[#8A9A5B]" />
            <h1 className="text-2xl sm:text-3xl font-bold text-[#3C4A3E] tracking-tight" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Become a Delivery Partner</h1>
          </div>
          <p className="text-sm text-[#8C7A6B]">Join our team & earn by delivering meals in Guntur & Krishna</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-4 animate-fade-in-up stagger-1">
          {error && (
            <div data-testid="delivery-register-error" className="p-3 rounded-xl bg-[#C2412A]/10 text-[#C2412A] text-sm">{error}</div>
          )}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#3C4A3E]">Full Name</Label>
            <Input data-testid="delivery-register-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#3C4A3E]">Email</Label>
            <Input data-testid="delivery-register-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#3C4A3E]">Phone Number</Label>
            <Input data-testid="delivery-register-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" required className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#3C4A3E]">Vehicle Type</Label>
            <Select value={vehicleType} onValueChange={setVehicleType}>
              <SelectTrigger data-testid="delivery-register-vehicle" className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-[#E6E2D8] bg-[#FDFBF7]">
                <SelectItem value="bike">Bike</SelectItem>
                <SelectItem value="scooter">Scooter</SelectItem>
                <SelectItem value="bicycle">Bicycle</SelectItem>
                <SelectItem value="car">Car</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#3C4A3E]">Password</Label>
            <div className="relative">
              <Input data-testid="delivery-register-password" type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" required className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50 pr-10" />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7A6B]">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <Button data-testid="delivery-register-submit" type="submit" disabled={loading} className="w-full rounded-xl bg-[#8A9A5B] hover:bg-[#6B8E4E] text-white font-semibold py-3 active:scale-95 transition-all duration-200">
            {loading ? "Registering..." : "Register as Delivery Partner"}
          </Button>
          <p className="text-center text-sm text-[#8C7A6B]">
            Already have an account?{" "}
            <Link to="/login" className="text-[#D35D47] font-semibold hover:underline">Sign In</Link>
          </p>
          <p className="text-center text-sm text-[#8C7A6B]">
            Want to order food instead?{" "}
            <Link to="/register" className="text-[#D35D47] font-semibold hover:underline">Customer Sign Up</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
