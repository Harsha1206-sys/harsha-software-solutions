import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ArrowRight, Clock, Leaf, Star, Truck } from "lucide-react";
import { Button } from "../components/ui/button";
import { useCart } from "../contexts/CartContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const HERO_IMG = "https://static.prod-images.emergentagent.com/jobs/84acba88-4787-4c3b-ad8f-0f04ab12edeb/images/162d9bae383d6d530eac28dd85147f00de12fa3c5d10315c1a425e1e8180a335.png";

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const { addItem } = useCart();

  useEffect(() => {
    axios.get(`${API}/categories`).then((r) => setCategories(r.data)).catch(() => {});
    axios.get(`${API}/menu`).then((r) => setFeatured(r.data.slice(0, 4))).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[85vh] flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="Home-cooked meals" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#3C4A3E]/80 via-[#3C4A3E]/50 to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-xl animate-fade-in-up">
            <span className="inline-block text-xs tracking-[0.3em] uppercase font-bold text-[#E5A93D] mb-4">
              Home-cooked with love
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-none font-bold text-white mb-6" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
              Taste the Warmth of Home
            </h1>
            <p className="text-base sm:text-lg text-[#F3EFEA]/90 leading-relaxed mb-8">
              Authentic home-cooked meals and snacks from Guntur & Krishna districts, prepared fresh daily, delivered straight from our family kitchen to your doorstep.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/menu">
                <Button data-testid="hero-browse-menu" className="rounded-full bg-[#D35D47] hover:bg-[#B04A3C] text-white px-8 py-3 text-sm font-semibold transition-all duration-300 active:scale-95">
                  Browse Menu <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-[#FDFBF7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              { icon: Leaf, title: "Fresh Ingredients", desc: "Only the freshest ingredients from local markets" },
              { icon: Clock, title: "Quick Delivery", desc: "Hot meals delivered within 30-45 minutes" },
              { icon: Truck, title: "Guntur & Krishna", desc: "Serving Guntur & Krishna districts only" },
            ].map((f, i) => (
              <div key={f.title} className={`flex items-start gap-4 p-6 rounded-2xl bg-[#FAF9F6] border border-[#E6E2D8] opacity-0 animate-fade-in-up stagger-${i + 1}`}>
                <div className="p-3 rounded-xl bg-[#D35D47]/10">
                  <f.icon className="w-5 h-5 text-[#D35D47]" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#3C4A3E]">{f.title}</h3>
                  <p className="text-sm text-[#8C7A6B] mt-1">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="py-16 bg-[#FAF9F6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <span className="text-xs tracking-[0.2em] uppercase font-bold text-[#8C7A6B]">What we offer</span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight leading-tight font-semibold text-[#3C4A3E] mt-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                Our Categories
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {categories.map((cat, i) => (
                <Link
                  to={`/menu?category=${cat.id}`}
                  key={cat.id}
                  data-testid={`category-${cat.id}`}
                  className={`group relative rounded-2xl overflow-hidden aspect-square opacity-0 animate-fade-in-up stagger-${i + 1}`}
                >
                  <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#3C4A3E]/70 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-lg font-bold text-white" style={{ fontFamily: "'Cormorant Garamond', serif" }}>{cat.name}</h3>
                    <p className="text-xs text-white/70 mt-1">{cat.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Items */}
      {featured.length > 0 && (
        <section className="py-16 bg-[#FDFBF7]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-10">
              <div>
                <span className="text-xs tracking-[0.2em] uppercase font-bold text-[#8C7A6B]">Popular picks</span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight leading-tight font-semibold text-[#3C4A3E] mt-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Featured Dishes
                </h2>
              </div>
              <Link to="/menu">
                <Button data-testid="view-all-menu" variant="ghost" className="text-[#D35D47] hover:text-[#B04A3C] text-sm font-semibold">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featured.map((item) => (
                <div
                  key={item.id}
                  data-testid={`featured-item-${item.id}`}
                  className="group rounded-2xl bg-[#FAF9F6] border border-[#E6E2D8] overflow-hidden transition-all duration-300 hover:shadow-md hover:-translate-y-1"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img src={item.image_url || "https://images.unsplash.com/photo-1767065703603-fb0f524d0466?w=400"} alt={item.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {item.is_veg && (
                        <span className="w-4 h-4 rounded-sm border-2 border-[#6B8E4E] flex items-center justify-center">
                          <span className="w-2 h-2 rounded-full bg-[#6B8E4E]" />
                        </span>
                      )}
                      <span className="text-xs text-[#8C7A6B]">{item.prep_time} min</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#3C4A3E]">{item.name}</h3>
                    <p className="text-sm text-[#8C7A6B] mt-1 line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between mt-4">
                      <span className="text-lg font-bold text-[#D35D47]">&#8377;{item.price.toFixed(0)}</span>
                      <Button
                        data-testid={`add-to-cart-${item.id}`}
                        onClick={() => addItem({ id: item.id, name: item.name, price: item.price, image_url: item.image_url })}
                        className="rounded-xl bg-[#D35D47] hover:bg-[#B04A3C] text-white text-xs px-4 py-2 active:scale-95 transition-all duration-200"
                      >
                        Add to Cart
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
