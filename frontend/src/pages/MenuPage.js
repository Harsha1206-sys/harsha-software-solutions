import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import { Search, Leaf, Clock, Plus, Minus } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { useCart } from "../contexts/CartContext";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function MenuPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const activeCategory = searchParams.get("category") || "";
  const { items: cartItems, addItem, updateQuantity } = useCart();

  useEffect(() => {
    axios.get(`${API}/categories`).then((r) => setCategories(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = {};
    if (activeCategory) params.category_id = activeCategory;
    if (search) params.search = search;
    axios.get(`${API}/menu`, { params }).then((r) => setItems(r.data)).catch(() => {});
  }, [activeCategory, search]);

  const getCartQty = (itemId) => {
    const ci = cartItems.find((c) => c.id === itemId);
    return ci ? ci.quantity : 0;
  };

  const handleAdd = (item) => {
    addItem({ id: item.id, name: item.name, price: item.price, image_url: item.image_url });
    toast.success(`${item.name} added to cart`);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 animate-fade-in-up">
          <span className="text-xs tracking-[0.2em] uppercase font-bold text-[#8C7A6B]">Explore</span>
          <h1 className="text-4xl sm:text-5xl tracking-tighter leading-none font-bold text-[#3C4A3E] mt-1" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
            Our Menu
          </h1>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C7A6B]" />
            <Input
              data-testid="menu-search"
              type="text"
              placeholder="Search dishes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 rounded-xl border-[#E6E2D8] bg-[#FDFBF7] focus:ring-2 focus:ring-[#D35D47]/50 focus:border-[#D35D47]"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              data-testid="filter-all"
              onClick={() => setSearchParams({})}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold tracking-wider uppercase transition-all duration-200 ${
                !activeCategory
                  ? "bg-[#D35D47] text-white"
                  : "bg-[#F3EFEA] text-[#8C7A6B] hover:bg-[#E6E2D8]"
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                data-testid={`filter-${cat.id}`}
                onClick={() => setSearchParams({ category: cat.id })}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold tracking-wider uppercase transition-all duration-200 ${
                  activeCategory === cat.id
                    ? "bg-[#D35D47] text-white"
                    : "bg-[#F3EFEA] text-[#8C7A6B] hover:bg-[#E6E2D8]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Grid */}
        {items.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-[#8C7A6B] text-lg">No dishes found. Try a different search or category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const qty = getCartQty(item.id);
              return (
                <div
                  key={item.id}
                  data-testid={`menu-item-${item.id}`}
                  className="group rounded-2xl bg-[#FDFBF7] border border-[#E6E2D8] overflow-hidden transition-all duration-300 hover:shadow-md hover:-translate-y-1"
                >
                  <div className="aspect-[16/10] overflow-hidden relative">
                    <img
                      src={item.image_url || "https://images.unsplash.com/photo-1767065703603-fb0f524d0466?w=400"}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {!item.is_available && (
                      <div className="absolute inset-0 bg-[#3C4A3E]/60 flex items-center justify-center">
                        <Badge className="bg-[#C2412A] text-white rounded-full">Unavailable</Badge>
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 mb-2">
                      {item.is_veg ? (
                        <span className="w-4 h-4 rounded-sm border-2 border-[#6B8E4E] flex items-center justify-center">
                          <span className="w-2 h-2 rounded-full bg-[#6B8E4E]" />
                        </span>
                      ) : (
                        <span className="w-4 h-4 rounded-sm border-2 border-[#C2412A] flex items-center justify-center">
                          <span className="w-2 h-2 rounded-full bg-[#C2412A]" />
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-[#8C7A6B]">
                        <Clock className="w-3 h-3" /> {item.prep_time} min
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#3C4A3E]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>{item.name}</h3>
                    <p className="text-sm text-[#8C7A6B] mt-1 line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between mt-4">
                      <span className="text-xl font-bold text-[#D35D47]">${item.price.toFixed(2)}</span>
                      {item.is_available && (
                        qty > 0 ? (
                          <div className="flex items-center gap-2">
                            <Button
                              data-testid={`qty-minus-${item.id}`}
                              size="icon"
                              variant="outline"
                              className="w-8 h-8 rounded-lg border-[#E6E2D8]"
                              onClick={() => updateQuantity(item.id, qty - 1)}
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="text-sm font-bold text-[#3C4A3E] w-6 text-center">{qty}</span>
                            <Button
                              data-testid={`qty-plus-${item.id}`}
                              size="icon"
                              className="w-8 h-8 rounded-lg bg-[#D35D47] hover:bg-[#B04A3C] text-white"
                              onClick={() => handleAdd(item)}
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            data-testid={`add-cart-${item.id}`}
                            onClick={() => handleAdd(item)}
                            className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white text-xs px-5 py-2 font-semibold active:scale-95 transition-all duration-200"
                          >
                            Add to Cart
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
