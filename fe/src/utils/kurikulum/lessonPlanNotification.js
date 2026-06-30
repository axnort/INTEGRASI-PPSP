import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSiswaAuth } from "../../context/SiswaAuthContext";
import { fetchLessonPlanSiswa } from "../../api/kurikulum/apiLessonPlan";

export function resolveUserNotifId(user) {
  const id = user?.id || user?.id_siswa || user?.ID_SISWA_TETAP || user?.nisn || user?.ID_USER || user?.NIS || user?.nis || user?.email;
  return id ? String(id) : "";
}

export function buildLessonPlanLastSeenKey(userOrId) {
  const userId =
    typeof userOrId === "object" ? resolveUserNotifId(userOrId) : String(userOrId || "");

  return userId ? `lesson_plan_last_seen_${userId}` : "";
}

export function extractMaxLessonPlanId(rows = []) {
  return rows.reduce((maxId, row) => {
    const id = Number(row?.ID_LESSON_PLAN || 0);
    return Number.isFinite(id) && id > maxId ? id : maxId;
  }, 0);
}

export function getLastSeenLessonPlan(userOrId) {
  const storageKey = buildLessonPlanLastSeenKey(userOrId);
  if (typeof window === "undefined" || !storageKey) return 0;

  const raw = localStorage.getItem(storageKey);
  const parsed = Number(raw || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function setLastSeenLessonPlan(userOrId, latestId) {
  const storageKey = buildLessonPlanLastSeenKey(userOrId);
  if (typeof window === "undefined" || !storageKey) return 0;

  const normalized = Number(latestId || 0);
  if (!Number.isFinite(normalized) || normalized <= 0) {
    return getLastSeenLessonPlan(userOrId);
  }

  const current = getLastSeenLessonPlan(userOrId);
  if (normalized > current) {
    localStorage.setItem(storageKey, String(normalized));
    return normalized;
  }

  return current;
}

export function hasNewLessonPlan(latestId, lastSeenId) {
  const latest = Number(latestId || 0);
  const lastSeen = Number(lastSeenId || 0);

  if (!Number.isFinite(latest) || latest <= 0) return false;
  if (!Number.isFinite(lastSeen) || lastSeen < 0) return true;

  return latest > lastSeen;
}

export function useLessonPlanNotification() {
    let siswaAuth = null;
    try {
        siswaAuth = useSiswaAuth();
    } catch (e) {}

    let auth = null;
    try {
        auth = useAuth();
    } catch (e) {}

    const storedUser = siswaAuth?.siswa || auth?.user;
    const userId = useMemo(() => resolveUserNotifId(storedUser), [storedUser]);

    const lessonPlanLastSeenStorageKey = useMemo(
        () => buildLessonPlanLastSeenKey(userId),
        [userId],
    );

    const [lastSeenLessonPlanId, setLastSeenLessonPlanId] = useState(() =>
        getLastSeenLessonPlan(userId),
    );

    const [latestLessonPlanId, setLatestLessonPlanId] = useState(0);

    useEffect(() => {
        setLastSeenLessonPlanId(getLastSeenLessonPlan(userId));
    }, [userId]);

    useEffect(() => {
        if (typeof window === "undefined" || !lessonPlanLastSeenStorageKey) return undefined;

        const handleStorage = (event) => {
            if (event.key === lessonPlanLastSeenStorageKey) {
                setLastSeenLessonPlanId(getLastSeenLessonPlan(userId));
            }
        };

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, [lessonPlanLastSeenStorageKey, userId]);

    // Fetch data using simple useEffect
    useEffect(() => {
        if (!userId) return;

        let active = true;
        const load = async () => {
            try {
                const response = await fetchLessonPlanSiswa({ page: 1, per_page: 1 });
                if (!active) return;
                
                const latestFromBackend = Number(response?.latest_lesson_plan_id || 0);
                if (Number.isFinite(latestFromBackend) && latestFromBackend > 0) {
                    setLatestLessonPlanId(latestFromBackend);
                } else {
                    const maxId = extractMaxLessonPlanId(
                        Array.isArray(response?.data) ? response.data : [],
                    );
                    setLatestLessonPlanId(maxId);
                }
            } catch (err) {
                console.warn("[useLessonPlanNotification] Failed to fetch notification:", err);
            }
        };

        load();
        
        // Poll every 60 seconds
        const interval = setInterval(load, 60000);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [userId]);

    const hasNew = useMemo(() => 
        hasNewLessonPlan(latestLessonPlanId, lastSeenLessonPlanId),
        [latestLessonPlanId, lastSeenLessonPlanId]
    );

    const markLatestSeen = useCallback(
        (latestId = latestLessonPlanId) => {
            if (!userId) return 0;

            const nextLastSeen = setLastSeenLessonPlan(userId, latestId);
            setLastSeenLessonPlanId(nextLastSeen);
            return nextLastSeen;
        },
        [latestLessonPlanId, userId],
    );

    const sidebarNotifications = useMemo(
        () => (hasNew ? { "/siswa/lesson-plan": true } : {}),
        [hasNew],
    );

    return {
        hasNewLessonPlan: hasNew,
        lastSeenLessonPlanId,
        latestLessonPlanId,
        lessonPlanLastSeenStorageKey,
        markLatestSeen,
        sidebarNotifications,
    };
}
