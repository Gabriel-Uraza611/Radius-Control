import { useCallback, useEffect, useRef, useState } from 'react';

/** Ejecuta una promesa (servicio de src/api) y expone data / loading / error / reload. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const callId = useRef(0);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const run = useCallback(fn, deps);

    const reload = useCallback(() => {
        const id = ++callId.current;
        setLoading(true);
        setError(null);
        run()
            .then((d) => {
                if (id === callId.current) setData(d);
            })
            .catch((e: Error) => {
                if (id === callId.current) setError(e.message);
            })
            .finally(() => {
                if (id === callId.current) setLoading(false);
            });
    }, [run]);

    useEffect(() => {
        reload();
    }, [reload]);

    return { data, setData, loading, error, reload };
}
