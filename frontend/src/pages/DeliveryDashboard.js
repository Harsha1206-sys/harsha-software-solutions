import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { Package, MapPin, Phone, Clock, DollarSign, Truck, Navigation, CheckCircle, ArrowRight, History, User } from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const ax = axios.create({ baseURL: API, withCredentials: true });

const STATUS_LABELS = { placed: "Placed", confirmed: "Confirmed", preparing: "Preparing", ready: "Ready", out_for_delivery: "On the Way", delivered: "Delivered", cancelled: "Cancelled" };
const STATUS_COLORS = { placed: "bg-[#E5A93D]/20 text-[#D69F3A]", confirmed: "bg-[#8A9A5B]/20 text-[#8A9A5B]", preparing: "bg-[#D35D47]/20 text-[#D35D47]", ready: "bg-[#6B8E4E]/20 text-[#6B8E4E]", out_for_delivery: "bg-[#8A9A5B]/20 text-[#8A9A5B]", delivered: "bg-[#6B8E4E]/20 text-[#6B8E4E]", cancelled: "bg-[#C2412A]/20 text-[#C2412A]" };

export default function DeliveryDashboard() {
  const [earnings, setEarnings] = useState(null);
  const [available, setAvailable] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(() => {
    Promise.all([
      ax.get("/delivery/earnings").then(r => setEarnings(r.data)).catch(() => {}),
      ax.get("/delivery/available-orders").then(r => setAvailable(r.data)).catch(() => {}),
      ax.get("/delivery/my-orders").then(r => setMyOrders(r.data)).catch(() => {}),
      ax.get("/delivery/history").then(r => setHistory(r.data)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const pickOrder = async (orderId) => {
    try {
      await ax.post(`/delivery/pick-order/${orderId}`);
      toast.success("Order picked! Check My Orders tab.");
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to pick order");
    }
  };

  const updateStatus = async (orderId, newStatus) => {
    try {
      await ax.put(`/delivery/update-status/${orderId}`, { order_status: newStatus });
      toast.success(`Order marked as ${STATUS_LABELS[newStatus]}`);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to update status");
    }
  };

  const openMaps = (address) => {
    const encoded = encodeURIComponent(address);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encoded}`, "_blank");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-[#D35D47] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]" data-testid="delivery-dashboard">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 animate-fade-in-up">
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-[#8C7A6B]">Delivery Partner</span>
          <h1 className="text-3xl sm:text-4xl tracking-tighter font-bold text-[#3C4A3E] mt-1" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
            My Deliveries
          </h1>
        </div>

        {/* Stats */}
        {earnings && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { icon: Package, label: "Active Orders", value: earnings.active_orders, color: "#D35D47" },
              { icon: Truck, label: "Total Deliveries", value: earnings.total_deliveries, color: "#8A9A5B" },
              { icon: DollarSign, label: "Today's Earnings", value: `\u20B9${earnings.today_earnings}`, color: "#E5A93D" },
              { icon: DollarSign, label: "Total Earnings", value: `\u20B9${earnings.total_earnings}`, color: "#6B8E4E" },
            ].map(s => (
              <div key={s.label} className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-4 transition-all duration-300 hover:shadow-sm hover:-translate-y-0.5">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl" style={{ backgroundColor: `${s.color}15` }}>
                    <s.icon className="w-5 h-5" style={{ color: s.color }} />
                  </div>
                  <div>
                    <p className="text-xs text-[#8C7A6B] font-medium">{s.label}</p>
                    <p className="text-xl font-bold text-[#3C4A3E]">{s.value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="available" className="space-y-6">
          <TabsList className="bg-[#F3EFEA] rounded-xl p-1">
            <TabsTrigger data-testid="tab-available" value="available" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">
              Available ({available.length})
            </TabsTrigger>
            <TabsTrigger data-testid="tab-my-orders" value="myorders" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">
              My Orders ({myOrders.length})
            </TabsTrigger>
            <TabsTrigger data-testid="tab-history" value="history" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">
              History ({history.length})
            </TabsTrigger>
          </TabsList>

          {/* Available Orders */}
          <TabsContent value="available" className="space-y-4">
            {available.length === 0 ? (
              <div className="text-center py-16">
                <Package className="w-12 h-12 text-[#E6E2D8] mx-auto mb-3" />
                <p className="text-[#8C7A6B]">No orders available for pickup right now</p>
                <p className="text-xs text-[#8C7A6B] mt-1">New orders will appear here automatically</p>
              </div>
            ) : (
              available.map(order => (
                <OrderCard key={order.id} order={order} type="available" onPick={pickOrder} onOpenMaps={openMaps} />
              ))
            )}
          </TabsContent>

          {/* My Active Orders */}
          <TabsContent value="myorders" className="space-y-4">
            {myOrders.length === 0 ? (
              <div className="text-center py-16">
                <Truck className="w-12 h-12 text-[#E6E2D8] mx-auto mb-3" />
                <p className="text-[#8C7A6B]">No active deliveries</p>
                <p className="text-xs text-[#8C7A6B] mt-1">Pick an order from Available tab to start delivering</p>
              </div>
            ) : (
              myOrders.map(order => (
                <OrderCard key={order.id} order={order} type="active" onUpdateStatus={updateStatus} onOpenMaps={openMaps} />
              ))
            )}
          </TabsContent>

          {/* History */}
          <TabsContent value="history" className="space-y-4">
            {history.length === 0 ? (
              <div className="text-center py-16">
                <History className="w-12 h-12 text-[#E6E2D8] mx-auto mb-3" />
                <p className="text-[#8C7A6B]">No completed deliveries yet</p>
              </div>
            ) : (
              history.map(order => (
                <OrderCard key={order.id} order={order} type="history" onOpenMaps={openMaps} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function OrderCard({ order, type, onPick, onUpdateStatus, onOpenMaps }) {
  return (
    <div data-testid={`delivery-order-${order.id}`} className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-5 transition-all duration-300 hover:shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-[#3C4A3E]">#{order.id.slice(0, 8)}</p>
            <Badge className={`rounded-full text-[10px] font-bold uppercase tracking-wider px-3 py-1 ${STATUS_COLORS[order.order_status]}`}>
              {STATUS_LABELS[order.order_status]}
            </Badge>
          </div>
          <p className="text-xs text-[#8C7A6B] mt-1">
            <Clock className="w-3 h-3 inline mr-1" />
            {new Date(order.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <span className="text-lg font-bold text-[#D35D47]">&#8377;{order.total_amount.toFixed(0)}</span>
      </div>

      {/* Items */}
      <div className="bg-[#FAF9F6] rounded-xl p-3 mb-3">
        <p className="text-xs font-semibold text-[#8C7A6B] mb-1 uppercase tracking-wider">Items</p>
        {order.items.map((it, i) => (
          <span key={i} className="text-sm text-[#3C4A3E] block">{it.name} x{it.quantity}</span>
        ))}
      </div>

      {/* Customer & Delivery Info */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm">
          <User className="w-4 h-4 text-[#8A9A5B] flex-shrink-0" />
          <span className="text-[#3C4A3E] font-medium">{order.user_name}</span>
        </div>
        <div className="flex items-start gap-2 text-sm">
          <MapPin className="w-4 h-4 text-[#D35D47] flex-shrink-0 mt-0.5" />
          <span className="text-[#3C4A3E]">{order.delivery_address}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Phone className="w-4 h-4 text-[#8A9A5B] flex-shrink-0" />
          <a href={`tel:${order.delivery_phone}`} className="text-[#D35D47] font-medium hover:underline">{order.delivery_phone}</a>
        </div>
        {order.notes && (
          <p className="text-xs text-[#8C7A6B] italic pl-6">Note: {order.notes}</p>
        )}
        <div className="flex items-center gap-2 text-xs text-[#8C7A6B]">
          <span>Payment: {order.payment_method === "cod" ? "Cash on Delivery" : "Paid Online"}</span>
          {order.payment_method === "cod" && (
            <Badge className="bg-[#E5A93D]/20 text-[#D69F3A] rounded-full text-[9px] font-bold">Collect &#8377;{order.total_amount.toFixed(0)}</Badge>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <Button
          data-testid={`maps-${order.id}`}
          onClick={() => onOpenMaps(order.delivery_address)}
          variant="outline"
          className="rounded-xl border-[#8A9A5B] text-[#8A9A5B] hover:bg-[#8A9A5B]/10 text-xs px-4 h-9"
        >
          <Navigation className="w-3 h-3 mr-1" /> Directions
        </Button>

        {type === "available" && (
          <Button
            data-testid={`pick-${order.id}`}
            onClick={() => onPick(order.id)}
            className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white text-xs px-4 h-9 active:scale-95 transition-all"
          >
            <Package className="w-3 h-3 mr-1" /> Pick This Order
          </Button>
        )}

        {type === "active" && order.order_status !== "out_for_delivery" && (
          <Button
            data-testid={`pickup-${order.id}`}
            onClick={() => onUpdateStatus(order.id, "out_for_delivery")}
            className="rounded-xl bg-[#8A9A5B] hover:bg-[#6B8E4E] text-white text-xs px-4 h-9 active:scale-95 transition-all"
          >
            <Truck className="w-3 h-3 mr-1" /> Picked Up & On the Way
          </Button>
        )}

        {type === "active" && order.order_status === "out_for_delivery" && (
          <Button
            data-testid={`deliver-${order.id}`}
            onClick={() => onUpdateStatus(order.id, "delivered")}
            className="rounded-xl bg-[#6B8E4E] hover:bg-[#5A7D3E] text-white text-xs px-4 h-9 active:scale-95 transition-all"
          >
            <CheckCircle className="w-3 h-3 mr-1" /> Mark Delivered
          </Button>
        )}

        {type === "history" && (
          <Badge className="bg-[#6B8E4E]/20 text-[#6B8E4E] rounded-full text-xs px-3 py-1.5 font-semibold">
            <CheckCircle className="w-3 h-3 mr-1 inline" /> Delivered
            {order.delivered_at && ` at ${new Date(order.delivered_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`}
          </Badge>
        )}
      </div>
    </div>
  );
}
