import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { Toaster } from "./components/ui/sonner";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HomePage from "./pages/HomePage";
import MenuPage from "./pages/MenuPage";
import CartPage from "./pages/CartPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CheckoutSuccessPage from "./pages/CheckoutSuccessPage";
import CustomerDashboard from "./pages/CustomerDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import DeliveryDashboard from "./pages/DeliveryDashboard";
import DeliveryRegisterPage from "./pages/DeliveryRegisterPage";

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-[#D35D47] border-t-transparent rounded-full" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<><Navbar /><HomePage /><Footer /></>} />
      <Route path="/menu" element={<><Navbar /><MenuPage /><Footer /></>} />
      <Route path="/cart" element={<><Navbar /><CartPage /></>} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/checkout/success" element={<><Navbar /><CheckoutSuccessPage /></>} />
      <Route path="/my-orders" element={<ProtectedRoute role="customer"><Navbar /><CustomerDashboard /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute role="admin"><Navbar /><AdminDashboard /></ProtectedRoute>} />
      <Route path="/delivery" element={<ProtectedRoute role="delivery"><Navbar /><DeliveryDashboard /></ProtectedRoute>} />
      <Route path="/delivery/register" element={<DeliveryRegisterPage />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppRoutes />
          <Toaster position="top-right" richColors />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
