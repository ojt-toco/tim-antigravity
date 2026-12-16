const express = require("express");

const VALID_POST_STATUSES = new Set(["open", "fulfilled"]);

function resolveUserId(req, fallback = "buyer-demo") {
  const rawId = req.user?.id ?? req.headers["x-user-id"];
  if (typeof rawId === "number" && Number.isFinite(rawId)) {
    return String(rawId);
  }
  if (typeof rawId === "string" && rawId.trim().length > 0) {
    return rawId.trim();
  }
  return fallback;
}

function resolveUserName(req, fallback = "Pembeli Demo") {
  const rawName =
    req.user?.name ??
    req.user?.username ??
    req.headers["x-user-name"];
  if (typeof rawName === "string" && rawName.trim().length > 0) {
    return rawName.trim();
  }
  return fallback;
}

function parsePositiveNumber(value) {
  if (typeof value === "boolean" || value === null || value === undefined) {
    return null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const normalized = /^\d{1,3}([.,]\d{3})+$/.test(trimmed)
      ? trimmed.replace(/[.,]/g, "")
      : trimmed;
    const num = Number(normalized);
    return Number.isFinite(num) && num > 0 ? num : null;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return null;
  }
  return num;
}

function createWantedRouter(supabase) {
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

  // GET /api/wanted-posts?category=&status=&q=
  router.get("/", async (req, res, next) => {
    try {
      const { category, status, q } = req.query;

      if (
        status !== undefined &&
        status !== "" &&
        status !== "all" &&
        !VALID_POST_STATUSES.has(status)
      ) {
        return res.status(400).json({
          error: "Query parameter 'status' harus bernilai 'open' atau 'fulfilled'.",
        });
      }

      let query = req.supabaseClient
        .from("wanted_posts")
        .select("*")
        .order("created_at", { ascending: false });

      if (typeof category === "string" && category.trim() && category !== "all") {
        query = query.eq("category", category.trim());
      }

      if (typeof status === "string" && VALID_POST_STATUSES.has(status)) {
        query = query.eq("status", status);
      }

      if (typeof q === "string" && q.trim()) {
        query = query.ilike("title", `%${q.trim()}%`);
      }

      const { data: posts, error } = await query;
      if (error) throw error;

      const postList = posts || [];
      if (postList.length === 0) {
        return res.json({ data: [] });
      }

      const postIds = postList.map((post) => post.id);
      const { data: offers, error: offersError } = await req.supabaseClient
        .from("wanted_offers")
        .select("wanted_post_id")
        .in("wanted_post_id", postIds);

      if (offersError) throw offersError;

      const offerCountMap = {};
      for (const offer of offers || []) {
        const key = String(offer.wanted_post_id);
        offerCountMap[key] = (offerCountMap[key] || 0) + 1;
      }

      const enriched = postList.map((post) => ({
        ...post,
        offer_count: offerCountMap[String(post.id)] || 0,
      }));

      return res.json({ data: enriched });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/wanted-posts/:id
  router.get("/:id", async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!id || String(id).trim() === "") {
        return res.status(400).json({ error: "Parameter 'id' tidak valid." });
      }

      const { data: post, error: postError } = await req.supabaseClient
        .from("wanted_posts")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (postError) throw postError;
      if (!post) {
        return res.status(404).json({
          error: "Postingan barang dicari tidak ditemukan.",
        });
      }

      const { data: offers, error: offersError } = await req.supabaseClient
        .from("wanted_offers")
        .select("*")
        .eq("wanted_post_id", post.id)
        .order("created_at", { ascending: false });

      if (offersError) throw offersError;

      const offerList = offers || [];
      return res.json({
        data: {
          ...post,
          offer_count: offerList.length,
          offers: offerList,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/wanted-posts
  router.post("/", async (req, res, next) => {
    try {
      const body = req.body || {};
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const description =
        typeof body.description === "string" ? body.description.trim() : "";
      const category =
        typeof body.category === "string" ? body.category.trim() : "";
      const location =
        typeof body.location === "string" ? body.location.trim() : "";
      const maxBudget = parsePositiveNumber(body.max_budget);

      if (!title) {
        return res.status(400).json({ error: "Field 'title' wajib diisi." });
      }
      if (!category) {
        return res.status(400).json({ error: "Field 'category' wajib diisi." });
      }
      if (maxBudget === null) {
        return res.status(400).json({
          error: "Field 'max_budget' wajib berupa angka lebih dari 0.",
        });
      }
      if (!location) {
        return res.status(400).json({ error: "Field 'location' wajib diisi." });
      }

      const userId =
        req.user?.id ||
        req.headers["x-user-id"] ||
        (typeof body.user_id === "string" && body.user_id.trim()) ||
        "buyer-demo";
      const authorName =
        (typeof body.author_name === "string" && body.author_name.trim()) ||
        resolveUserName(req, "Pembeli Demo");

      const payload = {
        user_id: String(userId).trim(),
        author_name: authorName,
        title,
        description,
        category,
        max_budget: maxBudget,
        location,
        status: "open",
      };

      const { data, error } = await req.supabaseClient
        .from("wanted_posts")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      return res.status(201).json({
        data: {
          ...data,
          offer_count: 0,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/wanted-posts/:id/offers
  router.post("/:id/offers", async (req, res, next) => {
    try {
      const { id } = req.params;
      const body = req.body || {};

      const { data: post, error: postError } = await req.supabaseClient
        .from("wanted_posts")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (postError) throw postError;
      if (!post) {
        return res.status(404).json({
          error: "Postingan barang dicari tidak ditemukan.",
        });
      }

      if (post.status === "fulfilled" || post.status !== "open") {
        return res.status(400).json({
          error:
            "Postingan ini sudah berstatus terpenuhi dan tidak menerima penawaran baru.",
        });
      }

      const sellerId = String(
        req.user?.id ||
          req.headers["x-user-id"] ||
          (typeof body.seller_id === "string" && body.seller_id.trim()) ||
          "seller-demo"
      ).trim();

      if (sellerId === String(post.user_id)) {
        return res.status(403).json({
          error:
            "Pemilik postingan tidak diperbolehkan mengajukan tawaran ke postingannya sendiri.",
        });
      }

      const sellerName =
        (typeof body.seller_name === "string" && body.seller_name.trim()) ||
        resolveUserName(req, "Penjual Demo");
      const offeredPrice = parsePositiveNumber(body.offered_price);
      const message =
        typeof body.message === "string" ? body.message.trim() : "";

      if (offeredPrice === null) {
        return res.status(400).json({
          error: "Field 'offered_price' wajib berupa angka lebih dari 0.",
        });
      }

      if (!message) {
        return res.status(400).json({
          error: "Field 'message' wajib diisi dengan catatan kondisi barang.",
        });
      }

      const rawProductId = body.product_id;
      const productId =
        rawProductId === undefined ||
        rawProductId === null ||
        String(rawProductId).trim() === ""
          ? null
          : String(rawProductId).trim();

      const payload = {
        wanted_post_id: post.id,
        seller_id: sellerId,
        seller_name: sellerName,
        product_id: productId,
        offered_price: offeredPrice,
        message,
        status: "pending",
      };

      const { data: insertedOffer, error: insertError } =
        await req.supabaseClient
          .from("wanted_offers")
          .insert(payload)
          .select()
          .single();

      if (insertError) throw insertError;

      return res.status(201).json({ data: insertedOffer });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/wanted-posts/:id/accept-offer
  router.patch("/:id/accept-offer", async (req, res, next) => {
    try {
      const { id } = req.params;
      const { offer_id } = req.body || {};

      if (
        offer_id === undefined ||
        offer_id === null ||
        String(offer_id).trim() === ""
      ) {
        return res.status(400).json({
          error: "Field 'offer_id' wajib diisi.",
        });
      }

      const { data: post, error: postError } = await req.supabaseClient
        .from("wanted_posts")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (postError) throw postError;
      if (!post) {
        return res.status(404).json({
          error: "Postingan barang dicari tidak ditemukan.",
        });
      }

      const explicitCallerId = req.user?.id ?? req.headers["x-user-id"];
      if (
        explicitCallerId !== undefined &&
        String(explicitCallerId).trim() !== "" &&
        String(explicitCallerId).trim() !== String(post.user_id)
      ) {
        return res.status(403).json({
          error: "Hanya pemilik postingan yang dapat menerima tawaran.",
        });
      }

      if (post.status === "fulfilled") {
        return res.status(400).json({
          error: "Postingan ini sudah berstatus terpenuhi.",
        });
      }

      const { data: targetOffer, error: targetError } = await req.supabaseClient
        .from("wanted_offers")
        .select("*")
        .eq("id", offer_id)
        .eq("wanted_post_id", post.id)
        .maybeSingle();

      if (targetError) throw targetError;
      if (!targetOffer) {
        return res.status(404).json({
          error: "Tawaran tidak ditemukan pada postingan ini.",
        });
      }

      const { data: acceptedOffer, error: acceptError } =
        await req.supabaseClient
          .from("wanted_offers")
          .update({ status: "accepted" })
          .eq("id", targetOffer.id)
          .eq("wanted_post_id", post.id)
          .select()
          .single();

      if (acceptError) throw acceptError;

      const { error: rejectError } = await req.supabaseClient
        .from("wanted_offers")
        .update({ status: "rejected" })
        .eq("wanted_post_id", post.id)
        .neq("id", targetOffer.id);

      if (rejectError) throw rejectError;

      const { data: updatedPost, error: updatePostError } =
        await req.supabaseClient
          .from("wanted_posts")
          .update({ status: "fulfilled" })
          .eq("id", post.id)
          .select()
          .single();

      if (updatePostError) throw updatePostError;

      const { data: allOffers, error: offersFetchError } =
        await req.supabaseClient
          .from("wanted_offers")
          .select("*")
          .eq("wanted_post_id", post.id)
          .order("created_at", { ascending: false });

      if (offersFetchError) throw offersFetchError;

      return res.json({
        data: {
          ...updatedPost,
          offer_count: (allOffers || []).length,
          accepted_offer: acceptedOffer,
          offers: allOffers || [],
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/wanted-posts/:id
  router.delete("/:id", async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!id || String(id).trim() === "") {
        return res.status(400).json({ error: "Parameter 'id' tidak valid." });
      }

      const { data: post, error: postError } = await req.supabaseClient
        .from("wanted_posts")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (postError) throw postError;
      if (!post) {
        return res.status(404).json({
          error: "Postingan barang dicari tidak ditemukan.",
        });
      }

      const requestedUserId =
        req.query?.user_id ??
        req.body?.user_id ??
        req.user?.id ??
        req.headers["x-user-id"];

      if (
        requestedUserId !== undefined &&
        requestedUserId !== null &&
        String(requestedUserId).trim() !== "" &&
        String(requestedUserId).trim() !== String(post.user_id)
      ) {
        return res.status(403).json({
          error: "Hanya pemilik postingan yang dapat menghapus postingan ini.",
        });
      }

      const { error: deleteOffersError } = await req.supabaseClient
        .from("wanted_offers")
        .delete()
        .eq("wanted_post_id", post.id);

      if (deleteOffersError) throw deleteOffersError;

      const { data: deletedPost, error: deletePostError } =
        await req.supabaseClient
          .from("wanted_posts")
          .delete()
          .eq("id", post.id)
          .select()
          .single();

      if (deletePostError) throw deletePostError;

      return res.json({
        message: "Postingan barang dicari berhasil dihapus.",
        data: deletedPost,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = {
  createWantedRouter,
  resolveUserId,
};
