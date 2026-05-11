import { useEffect, useState, useCallback } from "react";
import { useAuthStore } from "../store/auth";
import * as api from "../api/client";
import type { SummaryResponse } from "../api/types";

export function useSummary() {
  const token = useAuthStore((s) => s.token);
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getSummary();
      setData(res);
    } catch (e: any) {
      setError(e.message || "Veri çekilemedi.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}
