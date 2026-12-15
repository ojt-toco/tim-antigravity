const express = require("express");
const router = express.Router();

const BASE = "https://fakestoreapi.com/products";

async function ambil(url, res, next) {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error("FakeStore gagal");
    res.json(await r.json());
  } catch (err) {
    err.status = 502;
    next(err);
  }
}

router.get("/", (req, res, next) => ambil(BASE, res, next));

router.get("/categories", (req, res, next) =>
  ambil(`${BASE}/categories`, res, next)
);

router.get("/:id", (req, res, next) =>
  ambil(`${BASE}/${encodeURIComponent(req.params.id)}`, res, next)
);

module.exports = router;