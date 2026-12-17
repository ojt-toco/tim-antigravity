const router = require("express").Router();

router.post("/", async (req, res) => {
  try {
    const budget = Number(req.body.budget);
    const { category } = req.body;
    if (!(budget > 0)) {
      return res.status(400).json({ message: "Budget tidak valid" });
    }

    const url = category
      ? `https://fakestoreapi.com/products/category/${encodeURIComponent(category)}`
      : "https://fakestoreapi.com/products";
    const products = await (await fetch(url)).json();

    let total = 0;
    const items = [];
    for (const p of products.sort(() => Math.random() - 0.5)) {
      if (total + p.price <= budget) {
        items.push(p);
        total += p.price;
      }
    }

    res.json({ items, total: +total.toFixed(2), sisa: +(budget - total).toFixed(2) });
  } catch (err) {
    res.status(500).json({ message: "Gagal menyusun paket" });
  }
});

module.exports = router;