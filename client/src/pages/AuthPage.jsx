import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  FaArrowRight,
  FaBullhorn,
  FaLock,
  FaMapMarkerAlt,
  FaShoppingBag,
  FaStore,
  FaUser,
  FaUserPlus,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function sanitizeRedirect(raw) {
  if (typeof raw !== "string") return "/papan-dicari";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/papan-dicari";
  }
  return trimmed;
}

export default function AuthPage({ initialMode = "login" }) {
  const { isAuthenticated, loading, login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const redirectTo = sanitizeRedirect(searchParams.get("redirect"));
  const mode = location.pathname === "/register" ? "register" : initialMode;
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const [registerForm, setRegisterForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "buyer",
    shop_name: "",
    shop_city: "",
  });

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, loading, navigate, redirectTo]);

  const switchMode = (nextMode) => {
    setErrorMsg("");
    setInfoMsg("");
    const suffix = searchParams.get("redirect")
      ? `?redirect=${encodeURIComponent(redirectTo)}`
      : "";
    navigate(nextMode === "register" ? `/register${suffix}` : `/login${suffix}`, {
      replace: true,
    });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");
    setInfoMsg("");

    const email = loginForm.email.trim();
    const password = loginForm.password;
    if (!email || !password) {
      setErrorMsg("Email dan kata sandi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login({ email, password });
      showToast(`Selamat datang kembali, ${loggedUser.full_name}!`, "success");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.error ||
          "Gagal masuk. Periksa kembali email dan kata sandi Anda."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");
    setInfoMsg("");

    const full_name = registerForm.full_name.trim();
    const email = registerForm.email.trim();
    const password = registerForm.password;
    const role = registerForm.role;
    const shop_name = registerForm.shop_name.trim();
    const shop_city = registerForm.shop_city.trim();

    if (!full_name || !email || !password) {
      setErrorMsg("Nama lengkap, email, dan kata sandi wajib diisi.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }
    if (role === "seller" && (!shop_name || !shop_city)) {
      setErrorMsg("Akun Seller wajib mengisi Nama Toko dan Kota.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        full_name,
        email,
        password,
        role,
        shop_name: role === "seller" ? shop_name : undefined,
        shop_city: role === "seller" ? shop_city : undefined,
      });

      if (result.requiresEmailConfirmation) {
        setInfoMsg(
          result.message ||
            "Akun berhasil dibuat. Silakan cek email untuk verifikasi lalu masuk."
        );
        showToast("Pendaftaran berhasil! Cek email untuk konfirmasi.", "info");
        const suffix = searchParams.get("redirect")
          ? `?redirect=${encodeURIComponent(redirectTo)}`
          : "";
        navigate(`/login${suffix}`, { replace: true });
        return;
      }

      showToast(
        `Akun ${role === "seller" ? "Seller" : "Buyer"} berhasil dibuat!`,
        "success"
      );
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.error || "Pendaftaran gagal. Silakan coba lagi."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl items-center justify-center px-4 py-5 sm:px-6 sm:py-10">
      <div className="grid w-full overflow-hidden rounded-lg border border-zinc-200 bg-white lg:grid-cols-5">
        {/* Left Info Panel */}
        <div className="flex flex-col justify-between bg-brand p-5 text-brand-ink sm:p-8 lg:col-span-2">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="inline-flex h-8 w-auto items-center justify-center whitespace-nowrap rounded-lg bg-white px-2.5 text-sm font-bold text-zinc-900 sm:h-9 sm:px-3">
                Toco
              </span>
              <span className="text-base font-bold tracking-tight text-brand-ink">
                TOCO.ID
              </span>
            </Link>

            <h1 className="mt-5 text-xl font-bold leading-snug text-brand-ink sm:mt-8 sm:text-2xl">
              {mode === "login"
                ? "Masuk ke akun Anda"
                : "Daftar akun baru"}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-brand-ink-muted sm:mt-2.5 sm:text-sm">
              {mode === "login"
                ? "Akses Papan Dicari untuk memasang permintaan barang atau mengirim penawaran langsung sebagai penjual."
                : "Pilih peran sebagai Buyer untuk mencari barang impian, atau Seller untuk menawarkan stok toko Anda."}
            </p>
          </div>

          <div className="mt-6 hidden space-y-3 border-t border-brand-ink/15 pt-6 text-xs text-brand-ink-muted sm:block lg:mt-8">
            <div className="flex items-start gap-2.5">
              <FaBullhorn className="mt-0.5 shrink-0 text-brand-ink" />
              <span>
                <strong className="text-brand-ink">Buyer</strong> dapat memasang
                permintaan barang dan memilih penawaran terbaik.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <FaStore className="mt-0.5 shrink-0 text-brand-ink" />
              <span>
                <strong className="text-brand-ink">Seller</strong> dapat membalas
                permintaan dengan nama toko dan harga penawaran.
              </span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 lg:col-span-3">
          {/* Tabs */}
          <div className="mb-6 grid grid-cols-2 rounded-lg border border-zinc-200 bg-zinc-50 p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`cursor-pointer rounded-lg py-2 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-brand text-brand-ink"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`cursor-pointer rounded-lg py-2 text-sm font-semibold transition ${
                mode === "register"
                  ? "bg-brand text-brand-ink"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Daftar
            </button>
          </div>

          {searchParams.get("redirect") && (
            <div className="mb-4 rounded-lg border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs text-brand-ink">
              Setelah berhasil, Anda akan diarahkan kembali ke{" "}
              <code className="font-semibold">{redirectTo}</code>.
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 rounded-lg border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs font-medium text-brand-ink">
              {infoMsg}
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Email *
                </label>
                <div className="relative">
                  <FaUser className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-zinc-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={loginForm.email}
                    onChange={(e) =>
                      setLoginForm((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="nama@email.com"
                    className="w-full rounded-lg border border-zinc-200 py-2.5 pr-4 pl-9 text-sm text-zinc-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Kata Sandi *
                </label>
                <div className="relative">
                  <FaLock className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-zinc-400" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginForm.password}
                    onChange={(e) =>
                      setLoginForm((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-lg border border-zinc-200 py-2.5 pr-4 pl-9 text-sm text-zinc-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{submitting ? "Memproses..." : "Masuk Sekarang"}</span>
                {!submitting && <FaArrowRight className="text-xs" />}
              </button>

              <p className="pt-2 text-left text-xs text-zinc-500">
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className="cursor-pointer font-semibold text-zinc-900 underline hover:text-amber-700"
                >
                  Daftar di sini
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={registerForm.full_name}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      full_name: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Budi Santoso"
                  className="w-full rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={registerForm.email}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="nama@email.com"
                    className="w-full rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                    Kata Sandi (min. 6 karakter) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={registerForm.password}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
                  />
                </div>
              </div>

              {/* Role Picker */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Pilih Peran Akun *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setRegisterForm((prev) => ({ ...prev, role: "buyer" }))
                    }
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-left transition ${
                      registerForm.role === "buyer"
                        ? "border-brand bg-brand text-brand-ink"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    <FaShoppingBag className="shrink-0 text-sm" />
                    <div>
                      <span className="block text-xs font-bold">Buyer</span>
                      <span
                        className={`block text-[11px] ${
                          registerForm.role === "buyer"
                            ? "text-brand-ink-muted"
                            : "text-zinc-500"
                        }`}
                      >
                        Cari & beli barang
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setRegisterForm((prev) => ({ ...prev, role: "seller" }))
                    }
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-left transition ${
                      registerForm.role === "seller"
                        ? "border-brand bg-brand text-brand-ink"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    <FaStore className="shrink-0 text-sm" />
                    <div>
                      <span className="block text-xs font-bold">Seller</span>
                      <span
                        className={`block text-[11px] ${
                          registerForm.role === "seller"
                            ? "text-brand-ink-muted"
                            : "text-zinc-500"
                        }`}
                      >
                        Jual & ajukan tawaran
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {registerForm.role === "seller" && (
                <div className="grid gap-4 rounded-lg border border-brand-border bg-brand-soft/60 p-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-brand-ink">
                      Nama Toko *
                    </label>
                    <div className="relative">
                      <FaStore className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-brand-link" />
                      <input
                        type="text"
                        required
                        value={registerForm.shop_name}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({
                            ...prev,
                            shop_name: e.target.value,
                          }))
                        }
                        placeholder="Contoh: Kamera Jaya Store"
                        className="w-full rounded-lg border border-brand-border bg-white py-2 pr-3 pl-8 text-sm text-zinc-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-brand-ink">
                      Kota *
                    </label>
                    <div className="relative">
                      <FaMapMarkerAlt className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-brand-link" />
                      <input
                        type="text"
                        required
                        value={registerForm.shop_city}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({
                            ...prev,
                            shop_city: e.target.value,
                          }))
                        }
                        placeholder="Contoh: Bandung"
                        className="w-full rounded-lg border border-brand-border bg-white py-2 pr-3 pl-8 text-sm text-zinc-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FaUserPlus className="text-xs" />
                <span>{submitting ? "Mendaftarkan..." : "Buat Akun"}</span>
              </button>

              <p className="pt-2 text-left text-xs text-zinc-500">
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="cursor-pointer font-semibold text-zinc-900 underline hover:text-amber-700"
                >
                  Masuk di sini
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
