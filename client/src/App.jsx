import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { CompareProvider } from "./context/CompareContext";
import { LanguageProvider } from "./context/LanguageContext";
import { ToastProvider } from "./context/ToastContext";
import Footer from "./components/Footer";
import LoadingOverlay from "./components/LoadingOverlay";
import Navbar from "./components/Navbar";
import PageTransitionLoader from "./components/PageTransitionLoader";

const Home = lazy(() => import("./pages/Home"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Cart = lazy(() => import("./pages/Cart"));
const Compare = lazy(() => import("./pages/Compare"));
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const PapanDicariPage = lazy(() => import("./pages/PapanDicariPage"));
const WantedDetailPage = lazy(() => import("./pages/WantedDetailPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const Paket = lazy(() => import("./pages/Paket"));

function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <CompareProvider>
              <BrowserRouter>
                <div className="flex min-h-screen flex-col bg-[#FAFAF9] text-zinc-900">
                  <Navbar />
                  <PageTransitionLoader />
                  <div className="flex-1">
                    <Suspense
                      fallback={<LoadingOverlay isLoading message="Menyiapkan halaman..." />}
                    >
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
                    </Suspense>
                  </div>
                  <Footer />
                </div>
              </BrowserRouter>
            </CompareProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}

export default App;
