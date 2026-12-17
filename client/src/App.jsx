import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { CompareProvider } from "./context/CompareContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Compare from "./pages/Compare";
import HistoryPage from "./pages/HistoryPage";
import PapanDicariPage from "./pages/PapanDicariPage";
import WantedDetailPage from "./pages/WantedDetailPage";
import Paket from "./pages/Paket";

function App() {
  return (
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
              <Route path="/papan-dicari/:id" element={<WantedDetailPage />} />
            </Routes>
          </div>
        </BrowserRouter>
      </CompareProvider>
    </CartProvider>
  );
}

export default App;
