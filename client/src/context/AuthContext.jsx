import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  clearStoredSession,
  fetchMe,
  getStoredSession,
  loginUser,
  logoutUser,
  refreshAuthSession,
  registerUser,
  saveStoredSession,
  upgradeToSellerApi,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((sessionData, userData) => {
    if (!sessionData?.access_token || !userData) {
      clearStoredSession();
      setToken("");
      setUser(null);
      return;
    }

    const stored = {
      access_token: sessionData.access_token,
      refresh_token: sessionData.refresh_token || "",
      expires_at: sessionData.expires_at || null,
      user: userData,
    };
    saveStoredSession(stored);
    setToken(stored.access_token);
    setUser(userData);
  }, []);

  const clearAuth = useCallback(() => {
    clearStoredSession();
    setToken("");
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const stored = getStoredSession();
    if (!stored?.access_token) {
      clearAuth();
      return null;
    }

    try {
      const profile = await fetchMe(stored.access_token);
      applySession(stored, profile);
      return profile;
    } catch (err) {
      if (err?.response?.status === 401 && stored.refresh_token) {
        try {
          const refreshed = await refreshAuthSession(stored.refresh_token);
          applySession(refreshed.session, refreshed.user);
          return refreshed.user;
        } catch {
          clearAuth();
          return null;
        }
      }
      if (err?.response?.status === 401) {
        clearAuth();
      }
      throw err;
    }
  }, [applySession, clearAuth]);

  useEffect(() => {
    let active = true;

    async function initAuth() {
      const stored = getStoredSession();
      if (!stored?.access_token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const profile = await fetchMe(stored.access_token);
        if (!active) return;
        applySession(stored, profile);
      } catch (err) {
        if (!active) return;
        if (err?.response?.status === 401 && stored.refresh_token) {
          try {
            const refreshed = await refreshAuthSession(stored.refresh_token);
            if (!active) return;
            applySession(refreshed.session, refreshed.user);
          } catch {
            if (active) clearAuth();
          }
        } else {
          clearAuth();
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    initAuth();
    return () => {
      active = false;
    };
  }, [applySession, clearAuth]);

  const register = useCallback(
    async (payload) => {
      const response = await registerUser(payload);
      if (response?.requiresEmailConfirmation) {
        return {
          requiresEmailConfirmation: true,
          message: response.message,
          user: response?.data?.user || null,
        };
      }
      const data = response?.data ?? response;
      applySession(data.session, data.user);
      return {
        requiresEmailConfirmation: false,
        user: data.user,
      };
    },
    [applySession]
  );

  const login = useCallback(
    async (payload) => {
      const data = await loginUser(payload);
      applySession(data.session, data.user);
      return data.user;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    const activeToken = token || getStoredSession()?.access_token || "";
    try {
      if (activeToken) {
        await logoutUser(activeToken);
      }
    } catch {
      // Tetap bersihkan sesi lokal jika request logout gagal
    } finally {
      clearAuth();
    }
  }, [clearAuth, token]);

  const upgradeToSeller = useCallback(
    async ({ shop_name, shop_city }) => {
      const activeToken = token || getStoredSession()?.access_token || "";
      const updatedUser = await upgradeToSellerApi(
        { shop_name, shop_city },
        activeToken
      );
      const currentStored = getStoredSession();
      if (currentStored?.access_token) {
        applySession(currentStored, updatedUser);
      } else {
        setUser(updatedUser);
      }
      return updatedUser;
    },
    [applySession, token]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        register,
        login,
        logout,
        upgradeToSeller,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
