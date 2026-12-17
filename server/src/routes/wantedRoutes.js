const express = require("express");
const { createAuthMiddleware } = require("../middleware/authMiddleware");

const VALID_POST_STATUSES = new Set(["open", "fulfilled"]);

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

function isPostOwner(post, userId) {
  if (!post || !userId) return false;
  const uid = String(userId).trim();
  if (!uid) return false;
  return (
    (post.buyer_id && String(post.buyer_id).trim() === uid) ||
    (post.user_id && String(post.user_id).trim() === uid)
  );
}

async function fetchMyOffers(dbClient, userId) {
  const { data: offers, error: offersError } = await dbClient
    .from("wanted_offers")
    .select("*")
    .eq("seller_id", String(userId))
    .order("created_at", { ascending: false });

  if (offersError) throw offersError;

  const offerList = offers || [];
  if (offerList.length === 0) return [];

  const postIds = Array.from(
    new Set(offerList.map((o) => o.wanted_post_id).filter(Boolean))
  );

  const postMap = {};
  if (postIds.length > 0) {
    const { data: posts, error: postsError } = await dbClient
      .from("wanted_posts")
      .select("id, title, category, max_budget, location, status, author_name, created_at")
      .in("id", postIds);

    if (postsError) throw postsError;
    for (const post of posts || []) {
      postMap[String(post.id)] = post;
    }
  }

  return offerList.map((offer) => ({
    ...offer,
    wanted_post: postMap[String(offer.wanted_post_id)] || null,
  }));
}

function createWantedRouter(supabase) {
  const router = express.Router();
  const getClient = () =>
    typeof supabase === "function" ? supabase() : supabase;
  const { requireAuth, requireSeller } = createAuthMiddleware(getClient);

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

  // GET /api/wanted-posts?category=&status=&q= (Publik)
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

  // GET /api/wanted-posts/mine (Wajib login) - Didaftarkan sebelum /:id
  router.get("/mine", requireAuth, async (req, res, next) => {
    try {
      const dbClient = req.supabaseUserClient || req.supabaseClient;
      const uid = String(req.user.id);

      const { data: posts, error } = await dbClient
        .from("wanted_posts")
        .select("*")
        .or(`buyer_id.eq.${uid},user_id.eq.${uid}`)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const postList = posts || [];
      if (postList.length === 0) {
        return res.json({ data: [] });
      }

      const postIds = postList.map((p) => p.id);
      const { data: offers, error: offersError } = await dbClient
        .from("wanted_offers")
        .select("id, wanted_post_id, status, offered_price, shop_name, seller_name")
        .in("wanted_post_id", postIds);

      if (offersError) throw offersError;

      const offerCountMap = {};
      const acceptedOfferMap = {};
      for (const offer of offers || []) {
        const key = String(offer.wanted_post_id);
        offerCountMap[key] = (offerCountMap[key] || 0) + 1;
        if (offer.status === "accepted") {
          acceptedOfferMap[key] = offer;
        }
      }

      const enriched = postList.map((post) => ({
        ...post,
        offer_count: offerCountMap[String(post.id)] || 0,
        accepted_offer: acceptedOfferMap[String(post.id)] || null,
      }));

      return res.json({ data: enriched });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/wanted-posts/offers/mine (Wajib login)
  router.get("/offers/mine", requireAuth, async (req, res, next) => {
    try {
      const dbClient = req.supabaseUserClient || req.supabaseClient;
      const data = await fetchMyOffers(dbClient, req.user.id);
      return res.json({ data });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/wanted-posts/:id (Publik)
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

  // POST /api/wanted-posts (Wajib login)
  router.post("/", requireAuth, async (req, res, next) => {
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

      const dbClient = req.supabaseUserClient || req.supabaseClient;
      const payload = {
        user_id: req.user.id,
        buyer_id: req.user.id,
        author_name: req.user.full_name,
        title,
        description,
        category,
        max_budget: maxBudget,
        location,
        status: "open",
      };

      const { data, error } = await dbClient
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

  // POST /api/wanted-posts/:id/offers (Wajib login & role Seller)
  router.post("/:id/offers", requireAuth, requireSeller, async (req, res, next) => {
    try {
      const { id } = req.params;
      const body = req.body || {};
      const dbClient = req.supabaseUserClient || req.supabaseClient;

      const { data: post, error: postError } = await dbClient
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

      if (isPostOwner(post, req.user.id)) {
        return res.status(403).json({
          error:
            "Pemilik postingan tidak diperbolehkan mengajukan tawaran ke postingannya sendiri.",
        });
      }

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
        seller_id: req.user.id,
        seller_name: req.user.full_name,
        shop_name: req.user.shop_name,
        shop_city: req.user.shop_city,
        product_id: productId,
        offered_price: offeredPrice,
        message,
        status: "pending",
      };

      const { data: insertedOffer, error: insertError } = await dbClient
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

  async function handleAcceptOffer(req, res, next) {
    try {
      const { id, offerId: paramOfferId } = req.params;
      const offerId = paramOfferId ?? req.body?.offer_id;
      const dbClient = req.supabaseUserClient || req.supabaseClient;

      if (
        offerId === undefined ||
        offerId === null ||
        String(offerId).trim() === ""
      ) {
        return res.status(400).json({
          error: "ID tawaran ('offer_id') wajib diisi.",
        });
      }

      const { data: post, error: postError } = await dbClient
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

      if (!isPostOwner(post, req.user.id)) {
        return res.status(403).json({
          error: "Hanya pemilik postingan yang dapat menerima tawaran.",
        });
      }

      if (post.status === "fulfilled") {
        return res.status(400).json({
          error: "Postingan ini sudah berstatus terpenuhi.",
        });
      }

      const { data: targetOffer, error: targetError } = await dbClient
        .from("wanted_offers")
        .select("*")
        .eq("id", offerId)
        .eq("wanted_post_id", post.id)
        .maybeSingle();

      if (targetError) throw targetError;
      if (!targetOffer) {
        return res.status(404).json({
          error: "Tawaran tidak ditemukan pada postingan ini.",
        });
      }

      const { data: acceptedOffer, error: acceptError } = await dbClient
        .from("wanted_offers")
        .update({ status: "accepted" })
        .eq("id", targetOffer.id)
        .eq("wanted_post_id", post.id)
        .select()
        .single();

      if (acceptError) throw acceptError;

      const { error: rejectError } = await dbClient
        .from("wanted_offers")
        .update({ status: "rejected" })
        .eq("wanted_post_id", post.id)
        .neq("id", targetOffer.id);

      if (rejectError) throw rejectError;

      const { data: updatedPost, error: updatePostError } = await dbClient
        .from("wanted_posts")
        .update({ status: "fulfilled" })
        .eq("id", post.id)
        .select()
        .single();

      if (updatePostError) throw updatePostError;

      const { data: allOffers, error: offersFetchError } = await dbClient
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
  }

  // PATCH /api/wanted-posts/:id/accept-offer (Wajib login & pemilik)
  router.patch("/:id/accept-offer", requireAuth, handleAcceptOffer);

  // PATCH /api/wanted-posts/:id/offers/:offerId/accept (Alias sesuai spec, wajib login & pemilik)
  router.patch("/:id/offers/:offerId/accept", requireAuth, handleAcceptOffer);

  // DELETE /api/wanted-posts/:id (Wajib login & pemilik)
  router.delete("/:id", requireAuth, async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!id || String(id).trim() === "") {
        return res.status(400).json({ error: "Parameter 'id' tidak valid." });
      }

      const dbClient = req.supabaseUserClient || req.supabaseClient;
      const { data: post, error: postError } = await dbClient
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

      if (!isPostOwner(post, req.user.id)) {
        return res.status(403).json({
          error: "Hanya pemilik postingan yang dapat menghapus postingan ini.",
        });
      }

      const { error: deleteOffersError } = await dbClient
        .from("wanted_offers")
        .delete()
        .eq("wanted_post_id", post.id);

      if (deleteOffersError) throw deleteOffersError;

      const { data: deletedPost, error: deletePostError } = await dbClient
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

function createWantedOffersRouter(supabase) {
  const router = express.Router();
  const getClient = () =>
    typeof supabase === "function" ? supabase() : supabase;
  const { requireAuth } = createAuthMiddleware(getClient);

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

  // GET /api/wanted-offers/mine (Wajib login)
  router.get("/mine", requireAuth, async (req, res, next) => {
    try {
      const dbClient = req.supabaseUserClient || req.supabaseClient;
      const data = await fetchMyOffers(dbClient, req.user.id);
      return res.json({ data });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = {
  createWantedRouter,
  createWantedOffersRouter,
  isPostOwner,
};
