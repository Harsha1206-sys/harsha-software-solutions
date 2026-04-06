import { useEffect, useState } from "react";
import axios from "axios";
import { Clock, Package, CheckCircle, Truck, MapPin, ChefHat } from "lucide-react";
import { Badge } from "../components/ui/badge";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATUS_STEPS = ["placed", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"];
const STATUS_LABELS = {
  placed: "Placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "On the Way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const STATUS_COLORS = {
  placed: "bg-[#E5A93D]/20 text-[#D69F3A]",
  confirmed: "bg-[#8A9A5B]/20 text-[#8A9A5B]",
  preparing: "bg-[#D35D47]/20 text-[#D35D47]",
  ready: "bg-[#6B8E4E]/20 text-[#6B8E4E]",
  out_for_delivery: "bg-[#8A9A5B]/20 text-[#8A9A5B]",
  delivered: "bg-[#6B8E4E]/20 text-[#6B8E4E]",
  cancelled: "bg-[#C2412A]/20 text-[#C2412A]",
};

export default function CustomerDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/orders`, { withCredentials: true })
      .then((r) => setOrders(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-[#D35D47] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]" data-testid="customer-dashboard">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 animate-fade-in-up">
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-[#8C7A6B]">Your orders</span>
          <h1 className="text-3xl sm:text-4xl tracking-tighter font-bold text-[#3C4A3E] mt-1" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
            My Orders
          </h1>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 text-[#E6E2D8] mx-auto mb-3" />
            <p className="text-[#8C7A6B]">No orders yet. Start ordering from our menu!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} data-testid={`order-${order.id}`} className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-5 transition-all duration-300 hover:shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div>
                    <p className="text-xs text-[#8C7A6B]">Order #{order.id.slice(0, 8)}</p>
                    <p className="text-xs text-[#8C7A6B] mt-1">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {new Date(order.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`rounded-full text-[10px] font-bold uppercase tracking-wider px-3 py-1 ${STATUS_COLORS[order.order_status]}`}>
                      {STATUS_LABELS[order.order_status]}
                    </Badge>
                    <Badge className={`rounded-full text-[10px] font-bold uppercase tracking-wider px-3 py-1 ${order.payment_status === "paid" ? "bg-[#6B8E4E]/20 text-[#6B8E4E]" : "bg-[#E5A93D]/20 text-[#D69F3A]"}`}>
                      {order.payment_method === "cod" ? "COD" : order.payment_status}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-[#3C4A3E]">{item.name} x{item.quantity}</span>
                      <span className="text-[#8C7A6B]">&#8377;{item.line_total.toFixed(0)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-[#E6E2D8] flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-[#8C7A6B]">
                    <MapPin className="w-3 h-3" />
                    <span className="truncate max-w-[200px]">{order.delivery_address}</span>
                  </div>
                  <span className="text-base font-bold text-[#D35D47]">&#8377;{order.total_amount.toFixed(0)}</span>
                </div>

                {/* Delivery Partner Info */}
                {order.delivery_partner_name && (
                  <div className="mt-3 pt-3 border-t border-[#E6E2D8] flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#8A9A5B]" />
                    <span className="text-xs text-[#3C4A3E]">
                      <span className="font-semibold">{order.delivery_partner_name}</span>
                      {order.delivery_partner_phone && (
                        <a href={`tel:${order.delivery_partner_phone}`} className="text-[#D35D47] ml-1 hover:underline">{order.delivery_partner_phone}</a>
                      )}
                    </span>
                  </div>
                )}

                {/* Status Progress */}
                {order.order_status !== "cancelled" && (
                  <div className="mt-4 pt-3 border-t border-[#E6E2D8]">
                    <div className="flex items-center justify-between">
                      {STATUS_STEPS.map((step, i) => {
                        const currentIdx = STATUS_STEPS.indexOf(order.order_status);
                        const isActive = i <= currentIdx;
                        const icon = i === 0 ? Clock : i === 1 ? CheckCircle : i === 2 ? ChefHat : i === 3 ? Package : i === 4 ? Truck : CheckCircle;
                        const Icon = icon;
                        return (
                          <div key={step} className="flex flex-col items-center flex-1">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${isActive ? "bg-[#D35D47] text-white" : "bg-[#E6E2D8] text-[#8C7A6B]"}`}>
                              <Icon className="w-3 h-3" />
                            </div>
                            <span className={`text-[9px] mt-1 text-center ${isActive ? "text-[#D35D47] font-semibold" : "text-[#8C7A6B]"}`}>{STATUS_LABELS[step]}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
