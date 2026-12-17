import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { CompareProvider } from "./context/CompareContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Compare from "./pages/Compare";
import HistoryPage from "./pages/HistoryPage";
import PapanDicariPage from "./pages/PapanDicariPage";
import WantedDetailPage from "./pages/WantedDetailPage";
import AuthPage from "./pages/AuthPage";
import AccountPage from "./pages/AccountPage";
import Paket from "./pages/Paket";

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <CompareProvider>
            <BrowserRouter>
              <div className="min-h-screen bg-[#FAFAF9] text-zinc-900">
                <Navbar />
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/paket" element={<Paket />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/compare" element={<Compare />} />
                  <Route path="/riwayat" element={<HistoryPage />} />
                  <Route path="/papan-dicari" element={<PapanDicariPage />} />
                  <Route
                    path="/papan-dicari/:id"
                    element={<WantedDetailPage />}
                  />
                  <Route
                    path="/login"
                    element={<AuthPage initialMode="login" />}
                  />
                  <Route
                    path="/register"
                    element={<AuthPage initialMode="register" />}
                  />
                  <Route path="/akun" element={<AccountPage />} />
                </Routes>
              </div>
            </BrowserRouter>
          </CompareProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
