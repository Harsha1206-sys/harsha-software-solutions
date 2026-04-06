import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { Trash2, Minus, Plus, ShoppingBag, ArrowLeft, CreditCard, Banknote } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, cartTotal, cartCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [zones, setZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    axios.get(`${API}/delivery-zones`).then((r) => setZones(r.data.filter(z => z.is_active))).catch(() => {});
  }, []);

  const zone = zones.find((z) => z.id === selectedZone);
  const deliveryFee = zone ? zone.delivery_fee : 0;
  const grandTotal = cartTotal + deliveryFee;

  const handlePlaceOrder = async () => {
    if (!user) {
      toast.error("Please login to place an order");
      navigate("/login");
      return;
    }
    if (!address.trim()) {
      toast.error("Please enter delivery address");
      return;
    }
    if (!phone.trim()) {
      toast.error("Please enter phone number");
      return;
    }
    if (zone && cartTotal < zone.min_order) {
      toast.error(`Minimum order for this zone is \u20B9${zone.min_order}`);
      return;
    }

    setPlacing(true);
    try {
      const orderData = {
        items: items.map((i) => ({ item_id: i.id, quantity: i.quantity })),
        delivery_address: address,
        delivery_phone: phone,
        delivery_zone_id: selectedZone || null,
        payment_method: paymentMethod,
        notes,
        origin_url: window.location.origin,
      };
      const { data } = await axios.post(`${API}/orders`, orderData, { withCredentials: true });
      if (data.checkout_url) {
        clearCart();
        window.location.href = data.checkout_url;
      } else {
        clearCart();
        toast.success("Order placed successfully!");
        navigate("/my-orders");
      }
    } catch (e) {
      const msg = e.response?.data?.detail;
      toast.error(typeof msg === "string" ? msg : "Failed to place order");
    } finally {
      setPlacing(false);
    }
  };

  if (cartCount === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-4">
        <div className="text-center">
          <ShoppingBag className="w-16 h-16 text-[#E6E2D8] mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-[#3C4A3E] mb-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Your cart is empty</h2>
          <p className="text-[#8C7A6B] mb-6">Add some delicious items from our menu</p>
          <Link to="/menu">
            <Button data-testid="cart-browse-menu" className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white font-semibold px-6">
              Browse Menu
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-8 animate-fade-in-up">
          <Link to="/menu">
            <Button variant="ghost" size="icon" className="rounded-xl"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <div>
            <h1 className="text-3xl sm:text-4xl tracking-tighter font-bold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Your Cart</h1>
            <p className="text-sm text-[#8C7A6B]">{cartCount} item{cartCount !== 1 ? "s" : ""}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-3 space-y-4">
            {items.map((item) => (
              <div key={item.id} data-testid={`cart-item-${item.id}`} className="flex gap-4 p-4 bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl transition-all duration-300 hover:shadow-sm">
                <img src={item.image_url || "https://images.unsplash.com/photo-1767065703603-fb0f524d0466?w=200"} alt={item.name} className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-[#3C4A3E] text-sm">{item.name}</h3>
                  <p className="text-[#D35D47] font-bold mt-1">&#8377;{item.price.toFixed(0)}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <Button data-testid={`cart-minus-${item.id}`} size="icon" variant="outline" className="w-7 h-7 rounded-lg border-[#E6E2D8]" onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                    <Button data-testid={`cart-plus-${item.id}`} size="icon" className="w-7 h-7 rounded-lg bg-[#D35D47] hover:bg-[#B04A3C] text-white" onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <Button data-testid={`cart-remove-${item.id}`} size="icon" variant="ghost" className="w-7 h-7 text-[#C2412A] hover:bg-[#C2412A]/10 rounded-lg" onClick={() => removeItem(item.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <span className="text-sm font-bold text-[#3C4A3E]">&#8377;{(item.price * item.quantity).toFixed(0)}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Checkout Form */}
          <div className="lg:col-span-2">
            <div className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-6 space-y-5 sticky top-24">
              <h3 className="text-xl font-bold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Checkout</h3>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#3C4A3E]">Delivery Address</Label>
                <Textarea data-testid="checkout-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Enter your full address" className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50" rows={2} />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#3C4A3E]">Phone Number</Label>
                <Input data-testid="checkout-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50" />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#3C4A3E]">Delivery Zone</Label>
                <Select value={selectedZone} onValueChange={setSelectedZone}>
                  <SelectTrigger data-testid="checkout-zone" className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6]">
                    <SelectValue placeholder="Select delivery zone" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-[#E6E2D8] bg-[#FDFBF7]">
                    {zones.map((z) => (
                      <SelectItem key={z.id} value={z.id}>
                        {z.name} {z.delivery_fee > 0 ? `(+\u20B9${z.delivery_fee.toFixed(0)})` : "(Free)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#3C4A3E]">Notes (optional)</Label>
                <Input data-testid="checkout-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any special instructions?" className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] focus:ring-2 focus:ring-[#D35D47]/50" />
              </div>

              {/* Payment Method */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-[#3C4A3E]">Payment Method</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    data-testid="payment-cod"
                    onClick={() => setPaymentMethod("cod")}
                    className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all duration-200 ${paymentMethod === "cod" ? "border-[#D35D47] bg-[#D35D47]/5" : "border-[#E6E2D8] hover:border-[#D35D47]/30"}`}
                  >
                    <Banknote className="w-5 h-5 text-[#8A9A5B]" />
                    <div className="text-left">
                      <p className="text-xs font-semibold text-[#3C4A3E]">Cash</p>
                      <p className="text-[10px] text-[#8C7A6B]">Pay on delivery</p>
                    </div>
                  </button>
                  <button
                    data-testid="payment-stripe"
                    onClick={() => setPaymentMethod("stripe")}
                    className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all duration-200 ${paymentMethod === "stripe" ? "border-[#D35D47] bg-[#D35D47]/5" : "border-[#E6E2D8] hover:border-[#D35D47]/30"}`}
                  >
                    <CreditCard className="w-5 h-5 text-[#D35D47]" />
                    <div className="text-left">
                      <p className="text-xs font-semibold text-[#3C4A3E]">Card</p>
                      <p className="text-[10px] text-[#8C7A6B]">Pay with Stripe</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Summary */}
              <div className="pt-4 border-t border-[#E6E2D8] space-y-2">
                <div className="flex justify-between text-sm text-[#8C7A6B]">
                  <span>Subtotal</span>
                  <span>&#8377;{cartTotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm text-[#8C7A6B]">
                  <span>Delivery Fee</span>
                  <span>{deliveryFee === 0 ? "Free" : `\u20B9${deliveryFee.toFixed(0)}`}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-[#3C4A3E] pt-2 border-t border-[#E6E2D8]">
                  <span>Total</span>
                  <span className="text-[#D35D47]">&#8377;{grandTotal.toFixed(0)}</span>
                </div>
              </div>

              <Button
                data-testid="place-order-btn"
                onClick={handlePlaceOrder}
                disabled={placing}
                className="w-full rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white font-semibold py-3 active:scale-95 transition-all duration-200"
              >
                {placing ? "Placing Order..." : paymentMethod === "stripe" ? `Pay \u20B9${grandTotal.toFixed(0)}` : "Place Order (COD)"}
              </Button>

              {!user && (
                <p className="text-xs text-center text-[#C2412A]">You need to login before placing an order</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
