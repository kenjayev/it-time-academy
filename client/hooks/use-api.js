'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function useApi(path, options = {}) {
  const [data, setData] = useState(options.initialData ?? null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError(null);
    try {
      const payload = await api(path);
      setData(payload.data);
      setMeta(payload.meta ?? null);
    } catch (requestError) {
      setError(requestError);
    } finally {
      setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    let active = true;
    if (!path)
      return () => {
        active = false;
      };
    queueMicrotask(() => {
      if (active) load();
    });
    return () => {
      active = false;
    };
  }, [load, path]);
  return { data, setData, meta, loading, error, refresh: load };
}
