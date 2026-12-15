const path = require("path");
try {
  const dotenv = require("dotenv");
  dotenv.config({ path: path.resolve(__dirname, "../.env") });
  dotenv.config();
} catch {
  // Ignore dotenv errors in environments without local .env access
}

const cors = require("cors");
const express = require("express");
const { createClient } = require("@supabase/supabase-js");
const productRoutes = require("./routes/fakeStoreRoutes");
const { createHistoryRouter } = require("./routes/historyRoutes");

let cachedSupabase = null;

function getSupabaseClient() {
  if (cachedSupabase) return cachedSupabase;
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseKey) {
    return null;
  }
  try {
    new URL(supabaseUrl);
  } catch {
    return null;
  }
  cachedSupabase = createClient(supabaseUrl, supabaseKey);
  return cachedSupabase;
}

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/products", productRoutes);
app.use("/api/history", createHistoryRouter(getSupabaseClient));

app.use((err, req, res, next) => {
  console.error(err);
  res
    .status(err.status || 500)
    .json({ error: err.message || "Internal server Error!!!" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});