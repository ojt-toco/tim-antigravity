const {
  createSupabaseUserClient,
  getSupabaseClient,
} = require("../lib/supabase");

function extractBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization;
  if (typeof header !== "string") return "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

function normalizeRole(role) {
  return role === "seller" ? "seller" : "buyer";
}

function formatAuthUser(authUser, profile) {
  const fallbackName =
    authUser?.user_metadata?.full_name ||
    (authUser?.email ? authUser.email.split("@")[0] : "Pengguna");

  return {
    id: authUser.id,
    email: authUser.email || "",
    full_name: profile?.full_name || fallbackName,
    name: profile?.full_name || fallbackName,
    role: normalizeRole(profile?.role || authUser?.user_metadata?.role),
    shop_name: profile?.shop_name || "",
    shop_city: profile?.shop_city || "",
    created_at: profile?.created_at || authUser.created_at || null,
    updated_at: profile?.updated_at || null,
  };
}

async function ensureUserProfile(dbClient, authUser) {
  const { data: existing, error: selectError } = await dbClient
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  if (selectError) {
    throw selectError;
  }

  if (existing) {
    return existing;
  }

  const meta = authUser.user_metadata || {};
  const role = normalizeRole(meta.role);
  const fullName =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    (authUser.email ? authUser.email.split("@")[0] : "Pengguna");

  const payload = {
    id: authUser.id,
    full_name: fullName,
    role,
    shop_name:
      role === "seller" && typeof meta.shop_name === "string"
        ? meta.shop_name.trim() || null
        : null,
    shop_city:
      role === "seller" && typeof meta.shop_city === "string"
        ? meta.shop_city.trim() || null
        : null,
  };

  const { data: created, error: insertError } = await dbClient
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select()
    .single();

  if (insertError) {
    throw insertError;
  }

  return created;
}

function createAuthMiddleware(getClient = getSupabaseClient) {
  const resolveClient = () =>
    typeof getClient === "function" ? getClient() : getClient;

  async function requireAuth(req, res, next) {
    try {
      const baseClient = resolveClient();
      if (!baseClient) {
        return res.status(503).json({
          error:
            "Supabase belum dikonfigurasi di server/.env. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY (atau SUPABASE_ANON_KEY).",
        });
      }

      const token = extractBearerToken(req);
      if (!token) {
        return res.status(401).json({
          error: "Autentikasi diperlukan. Silakan masuk terlebih dahulu.",
        });
      }

      const { data, error } = await baseClient.auth.getUser(token);
      if (error || !data?.user) {
        return res.status(401).json({
          error: "Sesi tidak valid atau telah kedaluwarsa. Silakan masuk kembali.",
        });
      }

      const dbClient = createSupabaseUserClient(token) || baseClient;
      const profile = await ensureUserProfile(dbClient, data.user);

      req.authToken = token;
      req.authUser = data.user;
      req.userProfile = profile;
      req.user = formatAuthUser(data.user, profile);
      req.supabaseUserClient = dbClient;
      return next();
    } catch (err) {
      return next(err);
    }
  }

  function requireSeller(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        error: "Autentikasi diperlukan. Silakan masuk terlebih dahulu.",
      });
    }

    if (req.user.role !== "seller") {
      return res.status(403).json({
        error:
          "Hanya akun Seller (Penjual) yang dapat mengirim penawaran. Aktifkan mode penjual di halaman Akun Saya.",
      });
    }

    if (!req.user.shop_name || !req.user.shop_city) {
      return res.status(403).json({
        error:
          "Profil toko belum lengkap. Lengkapi Nama Toko dan Kota di halaman Akun Saya terlebih dahulu.",
      });
    }

    return next();
  }

  return {
    requireAuth,
    requireSeller,
  };
}

module.exports = {
  extractBearerToken,
  formatAuthUser,
  ensureUserProfile,
  createAuthMiddleware,
};
