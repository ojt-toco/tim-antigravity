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
const { createWantedRouter } = require("./routes/wantedRoutes");
const { createCompareRouter } = require("./routes/compareRoutes");

let cachedSupabase = null;

function readWorkerEnv() {
  try {
    const { env } = require("cloudflare:workers");
    return env || {};
  } catch {
    return {};
  }
}

function getGeminiKey() {
  return (process.env.GEMINI_API_KEY || readWorkerEnv().GEMINI_API_KEY || "").trim();
}

function getSupabaseClient() {
  if (cachedSupabase) return cachedSupabase;
  const workerEnv = readWorkerEnv();
  const supabaseUrl = (process.env.SUPABASE_URL || workerEnv.SUPABASE_URL || "").trim();
  const supabaseKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    workerEnv.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    workerEnv.SUPABASE_ANON_KEY ||
    ""
  ).trim();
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

const ALLOWED_ORIGINS = new Set([
  "https://frontend-ags.ojttracker.workers.dev",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.ojttracker\.workers\.dev$/i.test(origin)) {
    return true;
  }
  const extra = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return extra.includes(origin);
}

const corsOptions = {
  origin(origin, callback) {
    return callback(null, isAllowedOrigin(origin));
  },
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-user-id", "x-user-name"],
  optionsSuccessStatus: 204,
};

const app = express();
app.use(cors(corsOptions));
app.use(express.json());

app.use("/api/products", productRoutes);
app.use("/api/history", createHistoryRouter(getSupabaseClient));
app.use("/api/wanted-posts", createWantedRouter(getSupabaseClient));
app.use("/api/compare", createCompareRouter(getGeminiKey));
app.use("/api/paket", require("./routes/paketRoutes"));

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