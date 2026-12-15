const express = require("express");

const VALID_ACTIVITY_TYPES = new Set(["viewed", "purchased"]);

function resolveUserId(req) {
  const rawId = req.user?.id ?? req.headers["x-user-id"];
  if (typeof rawId === "number" && Number.isFinite(rawId)) {
    return String(rawId);
  }
  if (typeof rawId === "string" && rawId.trim().length > 0) {
    return rawId.trim();
  }
  return "buyer-demo";
}

function parsePositiveInt(value) {
  if (typeof value === "boolean" || value === null || value === undefined) {
    return null;
  }
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    return null;
  }
  return num;
}

function formatHistoryRow(row) {
  if (!row) return row;
  return {
    ...row,
    product: row.product ?? row.product_snapshot ?? null,
  };
}

function createHistoryRouter(supabase) {
  const router = express.Router();
  const getClient = () =>
    typeof supabase === "function" ? supabase() : supabase;

  router.use((req, res, next) => {
    const client = getClient();
    if (!client) {
      return res.status(503).json({
        error:
          "Supabase belum dikonfigurasi di server/.env. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY (atau SUPABASE_ANON_KEY).",
      });
    }
    req.supabaseClient = client;
    return next();
  });

  // GET /api/history?type=viewed|purchased
  router.get("/", async (req, res, next) => {
    try {
      const userId = resolveUserId(req);
      const { type } = req.query;

      if (type !== undefined && !VALID_ACTIVITY_TYPES.has(type)) {
        return res.status(400).json({
          error: "Query parameter 'type' harus bernilai 'viewed' atau 'purchased'.",
        });
      }

      let query = req.supabaseClient
        .from("buyer_product_history")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (type) {
        query = query.eq("activity_type", type);
      }

      const { data, error } = await query;
      if (error) throw error;

      return res.json({ data: (data || []).map(formatHistoryRow) });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/history
  router.post("/", async (req, res, next) => {
    try {
      const userId = resolveUserId(req);
      const {
        product_id,
        product,
        product_snapshot,
        activity_type,
        quantity = 1,
      } = req.body || {};
      const productData = product ?? product_snapshot;

      if (
        product_id === undefined ||
        product_id === null ||
        String(product_id).trim() === ""
      ) {
        return res.status(400).json({
          error: "Field 'product_id' wajib diisi.",
        });
      }

      if (
        !productData ||
        typeof productData !== "object" ||
        Array.isArray(productData)
      ) {
        return res.status(400).json({
          error: "Field 'product' wajib berupa objek produk yang valid.",
        });
      }

      if (!VALID_ACTIVITY_TYPES.has(activity_type)) {
        return res.status(400).json({
          error: "Field 'activity_type' harus bernilai 'viewed' atau 'purchased'.",
        });
      }

      const parsedQuantity = parsePositiveInt(quantity);
      if (parsedQuantity === null) {
        return res.status(400).json({
          error: "Field 'quantity' harus berupa bilangan bulat minimal 1.",
        });
      }

      const payload = {
        user_id: userId,
        product_id: String(product_id).trim(),
        product_snapshot: productData,
        activity_type,
        quantity: parsedQuantity,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await req.supabaseClient
        .from("buyer_product_history")
        .upsert(payload, { onConflict: "user_id,product_id,activity_type" })
        .select()
        .single();

      if (error) throw error;

      return res.status(200).json({ data: formatHistoryRow(data) });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/history/:id
  router.patch("/:id", async (req, res, next) => {
    try {
      const userId = resolveUserId(req);
      const { id } = req.params;

      if (!id || String(id).trim() === "") {
        return res.status(400).json({ error: "Parameter 'id' tidak valid." });
      }

      const parsedQuantity = parsePositiveInt(req.body?.quantity);
      if (parsedQuantity === null) {
        return res.status(400).json({
          error: "Field 'quantity' harus berupa bilangan bulat minimal 1.",
        });
      }

      const { data, error } = await req.supabaseClient
        .from("buyer_product_history")
        .update({
          quantity: parsedQuantity,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return res.status(404).json({
          error: "Item riwayat tidak ditemukan.",
        });
      }

      return res.json({ data: formatHistoryRow(data[0]) });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/history/:id
  router.delete("/:id", async (req, res, next) => {
    try {
      const userId = resolveUserId(req);
      const { id } = req.params;

      if (!id || String(id).trim() === "") {
        return res.status(400).json({ error: "Parameter 'id' tidak valid." });
      }

      const { data, error } = await req.supabaseClient
        .from("buyer_product_history")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return res.status(404).json({
          error: "Item riwayat tidak ditemukan.",
        });
      }

      return res.json({
        message: "Item riwayat berhasil dihapus.",
        data: formatHistoryRow(data[0]),
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = {
  createHistoryRouter,
  resolveUserId,
};
