import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import axios from "axios";
import { CheckCircle, Loader2 } from "lucide-react";
import { Button } from "../components/ui/button";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [status, setStatus] = useState("checking");
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!sessionId) {
      setStatus("error");
      return;
    }
    pollStatus();
  }, [sessionId]);

  const pollStatus = async () => {
    if (attempts >= 5) {
      setStatus("timeout");
      return;
    }
    try {
      const { data } = await axios.get(`${API}/payments/status/${sessionId}`, { withCredentials: true });
      if (data.payment_status === "paid") {
        setStatus("success");
      } else if (data.status === "expired") {
        setStatus("expired");
      } else {
        setAttempts((a) => a + 1);
        setTimeout(pollStatus, 2000);
      }
    } catch {
      setAttempts((a) => a + 1);
      setTimeout(pollStatus, 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        {status === "checking" && (
          <div className="animate-fade-in-up">
            <Loader2 className="w-12 h-12 text-[#D35D47] mx-auto mb-4 animate-spin" />
            <h2 className="text-2xl font-bold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Verifying Payment...</h2>
            <p className="text-sm text-[#8C7A6B] mt-2">Please wait while we confirm your payment.</p>
          </div>
        )}
        {status === "success" && (
          <div className="animate-fade-in-up">
            <CheckCircle className="w-16 h-16 text-[#6B8E4E] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Payment Successful!</h2>
            <p className="text-sm text-[#8C7A6B] mt-2 mb-6">Your order has been confirmed and is being prepared.</p>
            <Link to="/my-orders">
              <Button data-testid="success-view-orders" className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white font-semibold px-6">View My Orders</Button>
            </Link>
          </div>
        )}
        {(status === "error" || status === "expired" || status === "timeout") && (
          <div className="animate-fade-in-up">
            <h2 className="text-2xl font-bold text-[#3C4A3E] mb-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
              {status === "expired" ? "Payment Expired" : "Payment Issue"}
            </h2>
            <p className="text-sm text-[#8C7A6B] mb-6">
              {status === "timeout" ? "We're still checking your payment. Check your orders for an update." : "Something went wrong with your payment."}
            </p>
            <Link to="/my-orders">
              <Button data-testid="error-view-orders" className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white font-semibold px-6">View My Orders</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
