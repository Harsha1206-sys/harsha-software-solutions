import { useEffect, useState } from "react";
import axios from "axios";
import { Package, Users, DollarSign, ChefHat, Truck, Star, ClipboardList, Plus, Pencil, Trash2, Check, X, MapPin } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { Badge } from "../../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../../components/ui/dialog";
import { Switch } from "../../components/ui/switch";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const ax = axios.create({ baseURL: API, withCredentials: true });

const STATUS_LABELS = { placed: "Placed", confirmed: "Confirmed", preparing: "Preparing", ready: "Ready", out_for_delivery: "On the Way", delivered: "Delivered", cancelled: "Cancelled" };
const STATUS_COLORS = { placed: "bg-[#E5A93D]/20 text-[#D69F3A]", confirmed: "bg-[#8A9A5B]/20 text-[#8A9A5B]", preparing: "bg-[#D35D47]/20 text-[#D35D47]", ready: "bg-[#6B8E4E]/20 text-[#6B8E4E]", out_for_delivery: "bg-[#8A9A5B]/20 text-[#8A9A5B]", delivered: "bg-[#6B8E4E]/20 text-[#6B8E4E]", cancelled: "bg-[#C2412A]/20 text-[#C2412A]" };
const NEXT_STATUS = { placed: "confirmed", confirmed: "preparing", preparing: "ready", ready: "out_for_delivery", out_for_delivery: "delivered" };

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [zones, setZones] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");

  const fetchData = () => {
    ax.get("/admin/stats").then(r => setStats(r.data)).catch(() => {});
    ax.get("/orders/all").then(r => setOrders(r.data)).catch(() => {});
    ax.get("/menu").then(r => setMenuItems(r.data)).catch(() => {});
    ax.get("/categories").then(r => setCategories(r.data)).catch(() => {});
    ax.get("/delivery-zones").then(r => setZones(r.data)).catch(() => {});
    ax.get("/reviews").then(r => setReviews(r.data)).catch(() => {});
    ax.get("/admin/delivery-partners").then(r => setDeliveryPartners(r.data)).catch(() => {});
  };

  useEffect(() => { fetchData(); }, []);

  const filteredOrders = statusFilter ? orders.filter(o => o.order_status === statusFilter) : orders;

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await ax.put(`/orders/${orderId}/status`, { order_status: newStatus });
      toast.success(`Order status updated to ${STATUS_LABELS[newStatus]}`);
      fetchData();
    } catch { toast.error("Failed to update order"); }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]" data-testid="admin-dashboard">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 animate-fade-in-up">
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-[#8C7A6B]">Kitchen Control</span>
          <h1 className="text-3xl sm:text-4xl tracking-tighter font-bold text-[#3C4A3E] mt-1" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Dashboard</h1>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { icon: ClipboardList, label: "Total Orders", value: stats.total_orders, color: "#D35D47" },
              { icon: Package, label: "Pending", value: stats.pending_orders, color: "#E5A93D" },
              { icon: DollarSign, label: "Revenue", value: `\u20B9${stats.total_revenue.toFixed(0)}`, color: "#6B8E4E" },
              { icon: Truck, label: "Delivery Partners", value: stats.total_delivery_partners || 0, color: "#8A9A5B" },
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
        <Tabs defaultValue="orders" className="space-y-6">
          <TabsList className="bg-[#F3EFEA] rounded-xl p-1">
            <TabsTrigger data-testid="tab-orders" value="orders" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">Orders</TabsTrigger>
            <TabsTrigger data-testid="tab-menu" value="menu" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">Menu</TabsTrigger>
            <TabsTrigger data-testid="tab-zones" value="zones" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">Zones</TabsTrigger>
            <TabsTrigger data-testid="tab-delivery-partners" value="delivery" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">Delivery</TabsTrigger>
            <TabsTrigger data-testid="tab-reviews" value="reviews" className="rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#D35D47]">Reviews</TabsTrigger>
          </TabsList>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm font-medium text-[#3C4A3E]">Filter:</span>
              {["", "placed", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"].map(s => (
                <button key={s} data-testid={`order-filter-${s || "all"}`} onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${statusFilter === s ? "bg-[#D35D47] text-white" : "bg-[#F3EFEA] text-[#8C7A6B] hover:bg-[#E6E2D8]"}`}>
                  {s ? STATUS_LABELS[s] : "All"}
                </button>
              ))}
            </div>
            {filteredOrders.length === 0 ? (
              <p className="text-center py-10 text-[#8C7A6B]">No orders found</p>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map(order => (
                  <div key={order.id} data-testid={`admin-order-${order.id}`} className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                      <div>
                        <p className="text-sm font-semibold text-[#3C4A3E]">{order.user_name} <span className="text-xs text-[#8C7A6B] font-normal">({order.user_email})</span></p>
                        <p className="text-xs text-[#8C7A6B]">#{order.id.slice(0, 8)} &middot; {new Date(order.created_at).toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`rounded-full text-[10px] font-bold uppercase tracking-wider px-3 py-1 ${STATUS_COLORS[order.order_status]}`}>{STATUS_LABELS[order.order_status]}</Badge>
                        <span className="text-base font-bold text-[#D35D47]">&#8377;{order.total_amount.toFixed(0)}</span>
                      </div>
                    </div>
                    <div className="text-xs text-[#8C7A6B] mb-3 space-y-1">
                      {order.items.map((it, i) => <span key={i} className="block">{it.name} x{it.quantity} - &#8377;{it.line_total.toFixed(0)}</span>)}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs text-[#8C7A6B]">
                        <MapPin className="w-3 h-3" />{order.delivery_address}
                        <span className="ml-2">| {order.payment_method.toUpperCase()}</span>
                      </div>
                      <div className="flex gap-2">
                        {NEXT_STATUS[order.order_status] && (
                          <Button data-testid={`advance-${order.id}`} onClick={() => updateOrderStatus(order.id, NEXT_STATUS[order.order_status])}
                            className="text-xs rounded-xl bg-[#6B8E4E] hover:bg-[#5A7D3E] text-white px-3 py-1 h-auto">
                            <Check className="w-3 h-3 mr-1" />{STATUS_LABELS[NEXT_STATUS[order.order_status]]}
                          </Button>
                        )}
                        {order.order_status !== "cancelled" && order.order_status !== "delivered" && (
                          <Button data-testid={`cancel-${order.id}`} variant="outline" onClick={() => updateOrderStatus(order.id, "cancelled")}
                            className="text-xs rounded-xl border-[#C2412A] text-[#C2412A] hover:bg-[#C2412A]/10 px-3 py-1 h-auto">
                            <X className="w-3 h-3 mr-1" />Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                    {/* Delivery Partner Assignment */}
                    {order.order_status !== "cancelled" && order.order_status !== "delivered" && (
                      <div className="mt-3 pt-3 border-t border-[#E6E2D8] flex items-center gap-3">
                        <Truck className="w-4 h-4 text-[#8A9A5B] flex-shrink-0" />
                        {order.delivery_partner_name ? (
                          <span className="text-xs text-[#3C4A3E]">
                            <span className="font-semibold">{order.delivery_partner_name}</span>
                            {order.delivery_partner_phone && <span className="text-[#8C7A6B]"> ({order.delivery_partner_phone})</span>}
                          </span>
                        ) : (
                          <AssignPartnerDropdown orderId={order.id} partners={deliveryPartners} onRefresh={fetchData} />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Menu Tab */}
          <TabsContent value="menu" className="space-y-4">
            <MenuManager items={menuItems} categories={categories} onRefresh={fetchData} />
          </TabsContent>

          {/* Zones Tab */}
          <TabsContent value="zones" className="space-y-4">
            <ZoneManager zones={zones} onRefresh={fetchData} />
          </TabsContent>

          {/* Delivery Partners Tab */}
          <TabsContent value="delivery" className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                Delivery Partners ({deliveryPartners.length})
              </h3>
              <a href="/delivery/register" target="_blank" rel="noopener noreferrer">
                <Button data-testid="invite-delivery-btn" variant="outline" className="rounded-xl border-[#8A9A5B] text-[#8A9A5B] hover:bg-[#8A9A5B]/10 text-xs">
                  <Plus className="w-4 h-4 mr-1" />Invite Partner
                </Button>
              </a>
            </div>
            {deliveryPartners.length === 0 ? (
              <div className="text-center py-16 bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl">
                <Truck className="w-12 h-12 text-[#E6E2D8] mx-auto mb-3" />
                <p className="text-[#8C7A6B]">No delivery partners yet</p>
                <p className="text-xs text-[#8C7A6B] mt-1">Share the registration link: <span className="text-[#D35D47] font-mono">/delivery/register</span></p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {deliveryPartners.map(p => (
                  <div key={p.id} data-testid={`partner-${p.id}`} className="flex items-center gap-3 p-4 bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl">
                    <div className="p-2 rounded-xl bg-[#8A9A5B]/10">
                      <Truck className="w-5 h-5 text-[#8A9A5B]" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-[#3C4A3E]">{p.name}</h4>
                      <p className="text-xs text-[#8C7A6B]">{p.phone} &middot; {p.vehicle_type} &middot; {p.email}</p>
                    </div>
                    <Badge className={`rounded-full text-[9px] font-bold ${p.is_available ? "bg-[#6B8E4E]/20 text-[#6B8E4E]" : "bg-[#E5A93D]/20 text-[#D69F3A]"}`}>
                      {p.is_available ? "Available" : "Busy"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews" className="space-y-4">
            {reviews.length === 0 ? <p className="text-center py-10 text-[#8C7A6B]">No reviews yet</p> : (
              <div className="space-y-3">
                {reviews.map(r => (
                  <div key={r.id} className="bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-[#3C4A3E]">{r.user_name}</span>
                      <div className="flex gap-0.5">{[1,2,3,4,5].map(s => <Star key={s} className={`w-4 h-4 ${s <= r.rating ? "text-[#E5A93D] fill-[#E5A93D]" : "text-[#E6E2D8]"}`} />)}</div>
                    </div>
                    {r.comment && <p className="text-sm text-[#8C7A6B]">{r.comment}</p>}
                    <p className="text-xs text-[#8C7A6B] mt-2">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// =================== Menu Manager ===================
function MenuManager({ items, categories, onRefresh }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", price: "", category_id: "", image_url: "", is_available: true, is_veg: true, prep_time: "20" });

  const resetForm = () => setForm({ name: "", description: "", price: "", category_id: "", image_url: "", is_available: true, is_veg: true, prep_time: "20" });

  const openEdit = (item) => {
    setEditing(item.id);
    setForm({ name: item.name, description: item.description, price: String(item.price), category_id: item.category_id, image_url: item.image_url || "", is_available: item.is_available, is_veg: item.is_veg, prep_time: String(item.prep_time) });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = { ...form, price: parseFloat(form.price), prep_time: parseInt(form.prep_time) };
    try {
      if (editing) {
        await ax.put(`/menu/${editing}`, payload);
        toast.success("Item updated");
      } else {
        await ax.post("/menu", payload);
        toast.success("Item created");
      }
      setOpen(false);
      setEditing(null);
      resetForm();
      onRefresh();
    } catch { toast.error("Failed to save item"); }
  };

  const handleDelete = async (id) => {
    try {
      await ax.delete(`/menu/${id}`);
      toast.success("Item deleted");
      onRefresh();
    } catch { toast.error("Failed to delete item"); }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Menu Items ({items.length})</h3>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditing(null); resetForm(); } }}>
          <DialogTrigger asChild>
            <Button data-testid="add-menu-item-btn" className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white text-xs"><Plus className="w-4 h-4 mr-1" />Add Item</Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl border-[#E6E2D8] bg-[#FDFBF7] max-w-md max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle style={{ fontFamily: "'Cormorant Garamond', serif" }}>{editing ? "Edit Item" : "Add New Item"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div><Label className="text-xs">Name</Label><Input data-testid="menu-form-name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" /></div>
              <div><Label className="text-xs">Description</Label><Textarea data-testid="menu-form-desc" value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" rows={2} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">Price ($)</Label><Input data-testid="menu-form-price" type="number" step="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" /></div>
                <div><Label className="text-xs">Prep Time (min)</Label><Input data-testid="menu-form-prep" type="number" value={form.prep_time} onChange={e => setForm({...form, prep_time: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" /></div>
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <Select value={form.category_id} onValueChange={v => setForm({...form, category_id: v})}>
                  <SelectTrigger data-testid="menu-form-cat" className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent className="rounded-xl border-[#E6E2D8] bg-[#FDFBF7]">
                    {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Image URL</Label><Input data-testid="menu-form-img" value={form.image_url} onChange={e => setForm({...form, image_url: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" placeholder="https://..." /></div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Switch data-testid="menu-form-veg" checked={form.is_veg} onCheckedChange={v => setForm({...form, is_veg: v})} /><Label className="text-xs">Vegetarian</Label></div>
                <div className="flex items-center gap-2"><Switch data-testid="menu-form-available" checked={form.is_available} onCheckedChange={v => setForm({...form, is_available: v})} /><Label className="text-xs">Available</Label></div>
              </div>
              <Button data-testid="menu-form-save" onClick={handleSave} className="w-full rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white font-semibold">{editing ? "Update" : "Create"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map(item => (
          <div key={item.id} data-testid={`admin-menu-${item.id}`} className="flex gap-3 p-3 bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl">
            <img src={item.image_url || "https://images.unsplash.com/photo-1767065703603-fb0f524d0466?w=200"} alt={item.name} className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-[#3C4A3E] truncate">{item.name}</h4>
                {!item.is_available && <Badge className="bg-[#C2412A]/10 text-[#C2412A] text-[9px] rounded-full">OFF</Badge>}
              </div>
              <p className="text-xs text-[#8C7A6B] truncate">{item.description}</p>
              <p className="text-sm font-bold text-[#D35D47] mt-1">&#8377;{item.price.toFixed(0)}</p>
            </div>
            <div className="flex flex-col gap-1">
              <Button data-testid={`edit-menu-${item.id}`} size="icon" variant="ghost" className="w-7 h-7 rounded-lg" onClick={() => openEdit(item)}><Pencil className="w-3 h-3" /></Button>
              <Button data-testid={`delete-menu-${item.id}`} size="icon" variant="ghost" className="w-7 h-7 rounded-lg text-[#C2412A]" onClick={() => handleDelete(item.id)}><Trash2 className="w-3 h-3" /></Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// =================== Zone Manager ===================
function ZoneManager({ zones, onRefresh }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", delivery_fee: "0", min_order: "0", is_active: true });

  const resetForm = () => setForm({ name: "", description: "", delivery_fee: "0", min_order: "0", is_active: true });

  const openEdit = (z) => {
    setEditing(z.id);
    setForm({ name: z.name, description: z.description || "", delivery_fee: String(z.delivery_fee), min_order: String(z.min_order), is_active: z.is_active });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = { ...form, delivery_fee: parseFloat(form.delivery_fee), min_order: parseFloat(form.min_order) };
    try {
      if (editing) {
        await ax.put(`/delivery-zones/${editing}`, payload);
        toast.success("Zone updated");
      } else {
        await ax.post("/delivery-zones", payload);
        toast.success("Zone created");
      }
      setOpen(false); setEditing(null); resetForm(); onRefresh();
    } catch { toast.error("Failed to save zone"); }
  };

  const handleDelete = async (id) => {
    try { await ax.delete(`/delivery-zones/${id}`); toast.success("Zone deleted"); onRefresh(); } catch { toast.error("Failed to delete zone"); }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Delivery Zones ({zones.length})</h3>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditing(null); resetForm(); } }}>
          <DialogTrigger asChild>
            <Button data-testid="add-zone-btn" className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white text-xs"><Plus className="w-4 h-4 mr-1" />Add Zone</Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl border-[#E6E2D8] bg-[#FDFBF7] max-w-sm">
            <DialogHeader><DialogTitle style={{ fontFamily: "'Cormorant Garamond', serif" }}>{editing ? "Edit Zone" : "New Zone"}</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <div><Label className="text-xs">Name</Label><Input data-testid="zone-form-name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" /></div>
              <div><Label className="text-xs">Description</Label><Input data-testid="zone-form-desc" value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">Delivery Fee ($)</Label><Input data-testid="zone-form-fee" type="number" step="0.01" value={form.delivery_fee} onChange={e => setForm({...form, delivery_fee: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" /></div>
                <div><Label className="text-xs">Min Order ($)</Label><Input data-testid="zone-form-min" type="number" step="0.01" value={form.min_order} onChange={e => setForm({...form, min_order: e.target.value})} className="rounded-xl border-[#E6E2D8] bg-[#FAF9F6] mt-1" /></div>
              </div>
              <div className="flex items-center gap-2"><Switch data-testid="zone-form-active" checked={form.is_active} onCheckedChange={v => setForm({...form, is_active: v})} /><Label className="text-xs">Active</Label></div>
              <Button data-testid="zone-form-save" onClick={handleSave} className="w-full rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white font-semibold">{editing ? "Update" : "Create"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="space-y-3">
        {zones.map(z => (
          <div key={z.id} data-testid={`zone-${z.id}`} className="flex items-center justify-between p-4 bg-[#FDFBF7] border border-[#E6E2D8] rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[#8A9A5B]/10"><Truck className="w-5 h-5 text-[#8A9A5B]" /></div>
              <div>
                <h4 className="text-sm font-semibold text-[#3C4A3E]">{z.name}</h4>
                <p className="text-xs text-[#8C7A6B]">{z.description} &middot; Fee: &#8377;{z.delivery_fee.toFixed(0)} &middot; Min: &#8377;{z.min_order.toFixed(0)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`rounded-full text-[9px] font-bold ${z.is_active ? "bg-[#6B8E4E]/20 text-[#6B8E4E]" : "bg-[#C2412A]/20 text-[#C2412A]"}`}>{z.is_active ? "Active" : "Inactive"}</Badge>
              <Button data-testid={`edit-zone-${z.id}`} size="icon" variant="ghost" className="w-7 h-7 rounded-lg" onClick={() => openEdit(z)}><Pencil className="w-3 h-3" /></Button>
              <Button data-testid={`delete-zone-${z.id}`} size="icon" variant="ghost" className="w-7 h-7 rounded-lg text-[#C2412A]" onClick={() => handleDelete(z.id)}><Trash2 className="w-3 h-3" /></Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}


// =================== Assign Partner Dropdown ===================
function AssignPartnerDropdown({ orderId, partners, onRefresh }) {
  const [assigning, setAssigning] = useState(false);

  const assign = async (partnerId) => {
    setAssigning(true);
    try {
      await ax.put(`/admin/assign-delivery/${orderId}`, { delivery_partner_id: partnerId });
      toast.success("Delivery partner assigned");
      onRefresh();
    } catch { toast.error("Failed to assign"); }
    setAssigning(false);
  };

  if (partners.length === 0) {
    return <span className="text-xs text-[#8C7A6B]">No delivery partners available</span>;
  }

  return (
    <Select onValueChange={assign} disabled={assigning}>
      <SelectTrigger data-testid={`assign-partner-${orderId}`} className="h-7 rounded-lg border-[#E6E2D8] bg-[#FAF9F6] text-xs w-48">
        <SelectValue placeholder={assigning ? "Assigning..." : "Assign delivery partner"} />
      </SelectTrigger>
      <SelectContent className="rounded-xl border-[#E6E2D8] bg-[#FDFBF7]">
        {partners.map(p => (
          <SelectItem key={p.id} value={p.id} className="text-xs">{p.name} ({p.vehicle_type})</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
