import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, errorMessage, TOKEN_KEY } from "@/lib/api";
import { pickUser } from "@/lib/normalize";

export const ROLE_HOME = { customer: "/", store_owner: "/store", admin: "/admin" };
const PREVIEW_KEY = "blipout_preview_role";
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!token);
  const [previewRole, setPreviewRoleState] = useState(() => localStorage.getItem(PREVIEW_KEY));
  const [sessionError, setSessionError] = useState(null);
  const [tick, setTick] = useState(0);

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    setSessionError(null);
    api.session()
      .then((d) => setUser(pickUser(d)))
      .catch((e) => { if (e.response?.status === 401) signOut(); else setSessionError(errorMessage(e)); })
      .finally(() => setLoading(false));
  }, [token, signOut, tick]);

  const signIn = (t, u) => {
    localStorage.setItem(TOKEN_KEY, t);
    setUser(u);
    setToken(t);
  };

  const setPreviewRole = (r) => {
    localStorage.setItem(PREVIEW_KEY, r);
    setPreviewRoleState(r);
  };

  const role = previewRole || user?.role || "customer";
  return (
    <Ctx.Provider value={{ token, user, loading, role, signIn, signOut, setPreviewRole, isAuthed: !!token, sessionError, retrySession: () => setTick((t) => t + 1) }}>
      {children}
    </Ctx.Provider>
  );
}
