const router = require("express").Router();

const KATEGORI = ["electronics", "jewelery", "men's clothing", "women's clothing"];
const KURS = 18000;
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"];

async function susunPaket(budget, category) {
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
  return { items, total: +total.toFixed(2), sisa: +(budget - total).toFixed(2) };
}

async function tanyaGemini(teks) {
  const body = JSON.stringify({
    systemInstruction: {
      parts: [
        {
          text:
            `Ubah permintaan belanja pengguna menjadi JSON dengan format: ` +
            `{"budget_rp": <angka rupiah>, "category": "<salah satu dari ${KATEGORI.join(", ")} atau string kosong>"}. ` +
            `Contoh "500 ribu" = 500000. Pilih category yang paling sesuai, kosongkan jika ragu.`,
        },
      ],
    },
    contents: [{ role: "user", parts: [{ text: teks }] }],
    generationConfig: { responseMimeType: "application/json", maxOutputTokens: 1024 },
  });

  for (const model of MODELS) {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body,
      }
    );
    const ai = await r.json();
    if (r.ok) return ai.candidates?.[0]?.content?.parts?.[0]?.text;
    console.log("GEMINI GAGAL:", model, r.status, JSON.stringify(ai));
  }
  return null;
}

router.post("/", async (req, res) => {
  try {
    const budget = Number(req.body.budget);
    if (!(budget > 0)) return res.status(400).json({ message: "Budget tidak valid" });
    res.json(await susunPaket(budget, req.body.category));
  } catch (err) {
    res.status(500).json({ message: "Gagal menyusun paket" });
  }
});

router.post("/ai", async (req, res) => {
  try {
    const teks = req.body.teks?.trim();
    if (!teks) return res.status(400).json({ message: "Teks kosong" });

    const raw = await tanyaGemini(teks);
    if (!raw) return res.status(502).json({ message: "AI sedang tidak tersedia, coba lagi" });

    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : null;

    const budgetRp = Number(parsed?.budget_rp);
    if (!(budgetRp > 0)) {
      return res.status(422).json({ message: "Budget tidak terbaca, coba tulis nominalnya" });
    }
    const category = KATEGORI.includes(parsed.category) ? parsed.category : "";

    const hasil = await susunPaket(budgetRp / KURS, category);
    res.json({ ...hasil, budget_rp: budgetRp, category });
  } catch (err) {
    console.log("ERROR /ai:", err);
    res.status(500).json({ message: "Gagal memproses permintaan AI" });
  }
});

module.exports = router;