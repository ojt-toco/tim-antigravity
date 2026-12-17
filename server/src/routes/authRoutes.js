const express = require("express");
const {
  createSupabaseAnonClient,
  createSupabaseUserClient,
  getSupabaseClient,
  getSupabaseConfig,
} = require("../lib/supabase");
const {
  createAuthMiddleware,
  ensureUserProfile,
  formatAuthUser,
} = require("../middleware/authMiddleware");

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function createAuthRouter(getClient = getSupabaseClient) {
  const router = express.Router();
  const resolveClient = () =>
    typeof getClient === "function" ? getClient() : getClient;
  const { requireAuth } = createAuthMiddleware(resolveClient);

  router.use((req, res, next) => {
    const client = resolveClient();
    if (!client) {
      return res.status(503).json({
        error:
          "Supabase belum dikonfigurasi di server/.env. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY (atau SUPABASE_ANON_KEY).",
      });
    }
    req.supabaseClient = client;
    return next();
  });

  // POST /api/auth/register
  router.post("/register", async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";
      const fullName =
        typeof body.full_name === "string" ? body.full_name.trim() : "";
      const role = body.role === "seller" ? "seller" : "buyer";
      const shopName =
        typeof body.shop_name === "string" ? body.shop_name.trim() : "";
      const shopCity =
        typeof body.shop_city === "string" ? body.shop_city.trim() : "";

      if (!isValidEmail(email)) {
        return res.status(400).json({ error: "Format email tidak valid." });
      }
      if (password.length < 6) {
        return res.status(400).json({
          error: "Kata sandi minimal 6 karakter.",
        });
      }
      if (!fullName) {
        return res.status(400).json({
          error: "Nama lengkap wajib diisi.",
        });
      }
      if (role === "seller" && (!shopName || !shopCity)) {
        return res.status(400).json({
          error: "Akun Seller wajib mengisi Nama Toko dan Kota.",
        });
      }

      const config = getSupabaseConfig();
      const anonClient = createSupabaseAnonClient();
      if (!anonClient || !config) {
        return res.status(503).json({
          error: "Konfigurasi Supabase belum lengkap.",
        });
      }

      let createdUser = null;
      let session = null;

      if (config.serviceRoleKey) {
        const { data: adminData, error: adminError } =
          await req.supabaseClient.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: {
              full_name: fullName,
              role,
              shop_name: role === "seller" ? shopName : null,
              shop_city: role === "seller" ? shopCity : null,
            },
          });

        if (adminError) {
          const msg = (adminError.message || "").toLowerCase();
          if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
            return res.status(409).json({
              error: "Email sudah terdaftar. Silakan masuk dengan akun tersebut.",
            });
          }
          return res.status(400).json({
            error: adminError.message || "Gagal mendaftarkan akun.",
          });
        }

        createdUser = adminData.user;

        const { data: signInData, error: signInError } =
          await anonClient.auth.signInWithPassword({ email, password });

        if (signInError) {
          return res.status(500).json({
            error:
              signInError.message ||
              "Akun berhasil dibuat, namun gagal membuat sesi login.",
          });
        }
        session = signInData.session;
      } else {
        const { data: signUpData, error: signUpError } =
          await anonClient.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName,
                role,
                shop_name: role === "seller" ? shopName : null,
                shop_city: role === "seller" ? shopCity : null,
              },
            },
          });

        if (signUpError) {
          const msg = (signUpError.message || "").toLowerCase();
          if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
            return res.status(409).json({
              error: "Email sudah terdaftar. Silakan masuk dengan akun tersebut.",
            });
          }
          return res.status(400).json({
            error: signUpError.message || "Gagal mendaftarkan akun.",
          });
        }

        createdUser = signUpData.user;
        session = signUpData.session;
      }

      if (!createdUser) {
        return res.status(500).json({
          error: "Gagal membuat akun pengguna.",
        });
      }

      let profile = null;
      if (config.serviceRoleKey || session?.access_token) {
        const dbClient =
          createSupabaseUserClient(session?.access_token) || req.supabaseClient;
        const { data: upsertedProfile, error: profileError } = await dbClient
          .from("profiles")
          .upsert(
            {
              id: createdUser.id,
              full_name: fullName,
              role,
              shop_name: role === "seller" ? shopName : null,
              shop_city: role === "seller" ? shopCity : null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          )
          .select()
          .single();

        if (profileError) throw profileError;
        profile = upsertedProfile;
      }

      const formattedUser = formatAuthUser(createdUser, profile);

      if (!session) {
        return res.status(201).json({
          requiresEmailConfirmation: true,
          message:
            "Pendaftaran berhasil. Silakan cek email untuk verifikasi sebelum masuk.",
          data: {
            user: formattedUser,
            session: null,
          },
        });
      }

      return res.status(201).json({
        data: {
          user: formattedUser,
          session: {
            access_token: session.access_token,
            refresh_token: session.refresh_token,
            expires_at: session.expires_at,
          },
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/auth/login
  router.post("/login", async (req, res, next) => {
    try {
      const body = req.body || {};
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";

      if (!isValidEmail(email) || !password) {
        return res.status(400).json({
          error: "Email dan kata sandi wajib diisi dengan format yang valid.",
        });
      }

      const anonClient = createSupabaseAnonClient();
      if (!anonClient) {
        return res.status(503).json({
          error: "Konfigurasi Supabase belum lengkap.",
        });
      }

      const { data, error } = await anonClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data?.user || !data?.session) {
        const rawMsg = (error?.message || "").toLowerCase();
        if (rawMsg.includes("email not confirmed")) {
          return res.status(401).json({
            error: "Email belum dikonfirmasi. Silakan cek kotak masuk email Anda.",
          });
        }
        return res.status(401).json({
          error: "Email atau kata sandi salah.",
        });
      }

      const dbClient =
        createSupabaseUserClient(data.session.access_token) || req.supabaseClient;
      const profile = await ensureUserProfile(dbClient, data.user);

      return res.json({
        data: {
          user: formatAuthUser(data.user, profile),
          session: {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at,
          },
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/auth/refresh
  router.post("/refresh", async (req, res, next) => {
    try {
      const refreshToken =
        typeof req.body?.refresh_token === "string"
          ? req.body.refresh_token.trim()
          : "";

      if (!refreshToken) {
        return res.status(400).json({
          error: "Field 'refresh_token' wajib diisi.",
        });
      }

      const anonClient = createSupabaseAnonClient();
      if (!anonClient) {
        return res.status(503).json({
          error: "Konfigurasi Supabase belum lengkap.",
        });
      }

      const { data, error } = await anonClient.auth.refreshSession({
        refresh_token: refreshToken,
      });

      if (error || !data?.session || !data?.user) {
        return res.status(401).json({
          error: "Refresh token tidak valid atau kedaluwarsa.",
        });
      }

      const dbClient =
        createSupabaseUserClient(data.session.access_token) || req.supabaseClient;
      const profile = await ensureUserProfile(dbClient, data.user);

      return res.json({
        data: {
          user: formatAuthUser(data.user, profile),
          session: {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at,
          },
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/auth/logout
  router.post("/logout", async (req, res) => {
    return res.json({ message: "Berhasil keluar dari akun." });
  });

  // GET /api/auth/me
  router.get("/me", requireAuth, (req, res) => {
    return res.json({ data: req.user });
  });

  // PATCH /api/auth/upgrade-seller
  router.patch("/upgrade-seller", requireAuth, async (req, res, next) => {
    try {
      const body = req.body || {};
      const shopName =
        typeof body.shop_name === "string" ? body.shop_name.trim() : "";
      const shopCity =
        typeof body.shop_city === "string" ? body.shop_city.trim() : "";

      if (!shopName || !shopCity) {
        return res.status(400).json({
          error: "Nama Toko dan Kota wajib diisi untuk mengaktifkan mode Seller.",
        });
      }

      const dbClient = req.supabaseUserClient || req.supabaseClient;
      const { data: updatedProfile, error } = await dbClient
        .from("profiles")
        .update({
          role: "seller",
          shop_name: shopName,
          shop_city: shopCity,
          updated_at: new Date().toISOString(),
        })
        .eq("id", req.user.id)
        .select()
        .single();

      if (error) throw error;

      return res.json({
        message: "Mode Seller berhasil diaktifkan.",
        data: formatAuthUser(req.authUser, updatedProfile),
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = {
  createAuthRouter,
};
