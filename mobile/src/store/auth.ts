import { create } from "zustand";
import * as api from "../api/client";
import type { LoginResponse } from "../api/types";

interface AuthState {
  token: string | null;
  user: LoginResponse["user"] | null;
  hydrated: boolean;
  login: (clientCode: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  token: null,
  user: null,
  hydrated: false,

  login: async (clientCode: string, password: string) => {
    const res = await api.login({
      client_code: clientCode,
      password,
    });
    await api.saveToken(res.token);
    await api.saveUser(res.user);
    set({ token: res.token, user: res.user });
  },

  logout: async () => {
    await api.removeToken();
    await api.removeUser();
    set({ token: null, user: null });
  },

  loadSession: async () => {
    try {
      const [token, user] = await Promise.all([
        api.getToken(),
        api.getUser<LoginResponse["user"]>(),
      ]);
      if (token) {
        set({ token, user });
      }
    } catch {
      // oturum verisi okunamadi
    } finally {
      set({ hydrated: true });
    }
  },
}));
