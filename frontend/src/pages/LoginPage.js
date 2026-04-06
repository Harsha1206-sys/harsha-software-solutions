import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ChefHat, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate("/");
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in-up">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <ChefHat className="w-8 h-8 text-[#D35D47]" />
            <span className="text-2xl font-bold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Ghar Ka Khana</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#3C4A3E] tracking-tight" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Welcome Back</h1>
          <p className="text-sm text-[#8C7A6B] mt-2">Sign in to order your favorite meals</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-5 animate-fade-in-up stagger-1">
          {error && (
            <div data-testid="login-error" className="p-3 rounded-xl bg-[#C2412A]/10 text-[#C2412A] text-sm">{error}</div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium text-[#3C4A3E]">Email</Label>
            <Input
              data-testid="login-email"
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50 focus:border-[#D35D47]"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium text-[#3C4A3E]">Password</Label>
            <div className="relative">
              <Input
                data-testid="login-password"
                id="password"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50 focus:border-[#D35D47] pr-10"
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7A6B]">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <Button data-testid="login-submit" type="submit" disabled={loading} className="w-full rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white font-semibold py-3 active:scale-95 transition-all duration-200">
            {loading ? "Signing in..." : "Sign In"}
          </Button>
          <p className="text-center text-sm text-[#8C7A6B]">
            Don't have an account?{" "}
            <Link to="/register" data-testid="login-to-register" className="text-[#D35D47] font-semibold hover:underline">Sign Up</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
