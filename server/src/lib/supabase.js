const { createClient } = require("@supabase/supabase-js");

let cachedAdminSupabase = null;
let cachedConfigKey = "";

function readWorkerEnv() {
  try {
    const { env } = require("cloudflare:workers");
    return env || {};
  } catch {
    return {};
  }
}

function getEnvValue(name) {
  const workerEnv = readWorkerEnv();
  return (process.env[name] || workerEnv[name] || "").trim();
}

function getSupabaseConfig() {
  const url = getEnvValue("SUPABASE_URL");
  const serviceRoleKey = getEnvValue("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = getEnvValue("SUPABASE_ANON_KEY");

  if (!url) return null;
  try {
    new URL(url);
  } catch {
    return null;
  }

  if (!serviceRoleKey && !anonKey) return null;

  return {
    url,
    serviceRoleKey,
    anonKey,
    defaultKey: serviceRoleKey || anonKey,
  };
}

function getSupabaseClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  const configKey = `${config.url}::${config.defaultKey}`;
  if (cachedAdminSupabase && cachedConfigKey === configKey) {
    return cachedAdminSupabase;
  }

  cachedAdminSupabase = createClient(config.url, config.defaultKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedConfigKey = configKey;
  return cachedAdminSupabase;
}

function createSupabaseAnonClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  const key = config.anonKey || config.serviceRoleKey;
  return createClient(config.url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function createSupabaseUserClient(token) {
  const config = getSupabaseConfig();
  if (!config) return null;

  if (config.serviceRoleKey) {
    return getSupabaseClient();
  }

  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      : undefined,
  });
}

module.exports = {
  readWorkerEnv,
  getEnvValue,
  getSupabaseConfig,
  getSupabaseClient,
  createSupabaseAnonClient,
  createSupabaseUserClient,
};
