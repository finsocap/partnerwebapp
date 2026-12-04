import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { PartnerProfile } from "../types/partner";
import { clearPartnerSession, getPartnerToken, setPartnerToken } from "../api/client";
import { partnerApi } from "../api/partnerApi";

interface AuthContextType {
  token: string | null;
  partner: PartnerProfile | null;
  loading: boolean;
  profileLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getPartnerToken());
  const [partner, setPartner] = useState<PartnerProfile | null>(() => {
    try {
      const raw = localStorage.getItem("finsocap_partner_profile");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState<boolean>(() => Boolean(getPartnerToken()));

  const refreshProfile = async () => {
    if (!getPartnerToken()) {
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    try {
      const res = await partnerApi.auth.me();
      if (res?.data) {
        setPartner(res.data);
        localStorage.setItem("finsocap_partner_profile", JSON.stringify(res.data));
      }
    } catch {
      // handled by apiRequest 401
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      refreshProfile();
    } else {
      setProfileLoading(false);
    }
  }, [token]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await partnerApi.auth.login(email, password);
      const jwt = res.data?.token;
      if (!jwt) throw new Error("Token not received from server");
      setPartnerToken(jwt);
      setToken(jwt);
      const profile = res.data?.partner || res.data?.user || null;
      if (profile) {
        setPartner(profile);
        localStorage.setItem("finsocap_partner_profile", JSON.stringify(profile));
      }
      await refreshProfile();
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearPartnerSession();
    setToken(null);
    setPartner(null);
    setProfileLoading(false);
  };

  return (
    <AuthContext.Provider value={{ token, partner, loading, profileLoading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
