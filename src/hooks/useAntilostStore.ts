import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  FareCondition,
  FareRange,
  FareRoute,
  INITIAL_FARES,
  INITIAL_LANDMARKS,
  INITIAL_PRICE_FLAGS,
  INITIAL_ROUTES,
  LandmarkGuide,
  NavigationRoute,
  OFFLINE_PACKS,
  PriceFlagItem,
  TransportMode,
} from '../data/antilostData';

const STORAGE_KEYS = {
  landmarks: 'antilost_landmarks_v4',
  fares: 'antilost_fares_v2',
  routes: 'antilost_routes_v5',
  legacyRoutesV4: 'antilost_routes_v4',
  savedRoutes: 'antilost_saved_routes_v3',
  packs: 'antilost_saved_packs_v1',
  lowData: 'antilost_low_data_v1',
  priceFlags: 'antilost_price_flags_v5',
  contributorMetrics: 'antilost_contributor_metrics_v4',
};

const ROUTE_CACHE_NAME = 'antilost-saved-routes-v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function cacheRouteAssets(route: NavigationRoute): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(ROUTE_CACHE_NAME);
    const urls = Array.from(
      new Set([route.thumbnailImage, ...route.steps.map((step) => step.image)]),
    );
    await Promise.allSettled(urls.map((url) => cache.add(url)));
  } catch {
    // Gracefully fall back to localStorage metadata caching
  }
}

export interface OfflineStorageSummary {
  totalKb: number;
  budgetKb: number;
  percentUsed: number;
  packsCount: number;
  savedRoutesCount: number;
  landmarksCount: number;
  faresCount: number;
}

export interface ContributorMetrics {
  photosUploaded: number;
  faresVerified: number;
  helpfulVotes: number;
}

export interface ContributorBadgeInfo {
  title: string;
  nextGoal: string;
}

export function computeContributorBadge(metrics: ContributorMetrics): ContributorBadgeInfo {
  const score = metrics.photosUploaded * 3 + metrics.faresVerified * 2 + metrics.helpfulVotes;
  if (score >= 45) {
    return {title: 'Senior Town Guide', nextGoal: 'Top verified indigene tier'};
  }
  if (score >= 20) {
    return {
      title: 'Trusted Street Verifier',
      nextGoal: `${45 - score} points to Senior Town Guide`,
    };
  }
  return {
    title: 'Neighborhood Scout',
    nextGoal: `${20 - score} points to Trusted Street Verifier`,
  };
}

function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function useAntilostStoreInternal() {
  const [landmarks, setLandmarks] = useState<LandmarkGuide[]>(() =>
    readStorage<LandmarkGuide[]>(STORAGE_KEYS.landmarks, INITIAL_LANDMARKS),
  );
  const [fares, setFares] = useState<FareRoute[]>(() =>
    readStorage<FareRoute[]>(STORAGE_KEYS.fares, INITIAL_FARES),
  );
  const [routes, setRoutes] = useState<NavigationRoute[]>(() => {
    const storedV5 = readStorage<NavigationRoute[] | null>(STORAGE_KEYS.routes, null);
    if (storedV5 && storedV5.length >= INITIAL_ROUTES.length) {
      return storedV5;
    }
    const legacyV4 = readStorage<NavigationRoute[]>(STORAGE_KEYS.legacyRoutesV4, []);
    const userUploads = legacyV4.filter((r) => r.id.startsWith('rt-user-'));
    return [...userUploads, ...INITIAL_ROUTES];
  });
  const [savedRouteIds, setSavedRouteIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.savedRoutes, ['rt-ilorin-tanke-campus']),
  );
  const [savedPacks, setSavedPacks] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.packs, ['pack-ilorin']),
  );
  const [lowDataMode, setLowDataMode] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.lowData, false),
  );
  const [priceFlags, setPriceFlags] = useState<PriceFlagItem[]>(() =>
    readStorage<PriceFlagItem[]>(STORAGE_KEYS.priceFlags, INITIAL_PRICE_FLAGS),
  );
  const [contributorMetrics, setContributorMetrics] = useState<ContributorMetrics>(() =>
    readStorage<ContributorMetrics>(STORAGE_KEYS.contributorMetrics, {
      photosUploaded: 3,
      faresVerified: 7,
      helpfulVotes: 18,
    }),
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.landmarks, JSON.stringify(landmarks));
    } catch {
      // Ignore quota errors
    }
  }, [landmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fares, JSON.stringify(fares));
    } catch {
      // Ignore
    }
  }, [fares]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.routes, JSON.stringify(routes));
    } catch {
      // Ignore
    }
  }, [routes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedRoutes, JSON.stringify(savedRouteIds));
    } catch {
      // Ignore
    }
  }, [savedRouteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.packs, JSON.stringify(savedPacks));
    } catch {
      // Ignore
    }
  }, [savedPacks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lowData, JSON.stringify(lowDataMode));
    } catch {
      // Ignore
    }
  }, [lowDataMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.priceFlags, JSON.stringify(priceFlags));
    } catch {
      // Ignore
    }
  }, [priceFlags]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.contributorMetrics, JSON.stringify(contributorMetrics));
    } catch {
      // Ignore
    }
  }, [contributorMetrics]);

  const addLandmark = useCallback((landmark: LandmarkGuide) => {
    setLandmarks((prev) => [landmark, ...prev]);
  }, []);

  /** Publishes a complete Indigene upload straight into the shared Traveler Route Feed + Landmarks */
  const addRouteContribution = useCallback(
    (newRoute: NavigationRoute, landmarkRecord: LandmarkGuide) => {
      setRoutes((prev) => {
        const next = [newRoute, ...prev];
        writeStorage(STORAGE_KEYS.routes, next);
        return next;
      });
      setLandmarks((prev) => {
        const next = [landmarkRecord, ...prev];
        writeStorage(STORAGE_KEYS.landmarks, next);
        return next;
      });
      setContributorMetrics((prev) => {
        const next = {
          ...prev,
          photosUploaded: prev.photosUploaded + 1,
          faresVerified: prev.faresVerified + 1,
        };
        writeStorage(STORAGE_KEYS.contributorMetrics, next);
        return next;
      });
    },
    [],
  );

  /** Updates an existing Indigene uploaded place in both Traveler Feed & Indigene Dashboard */
  const updateRouteContribution = useCallback(
    (updatedRoute: NavigationRoute, updatedLandmark?: LandmarkGuide) => {
      setRoutes((prev) => {
        const next = prev.map((rt) => (rt.id === updatedRoute.id ? updatedRoute : rt));
        writeStorage(STORAGE_KEYS.routes, next);
        return next;
      });
      if (updatedLandmark) {
        setLandmarks((prev) => {
          const exists = prev.some((lm) => lm.id === updatedLandmark.id);
          const next = exists
            ? prev.map((lm) => (lm.id === updatedLandmark.id ? updatedLandmark : lm))
            : [updatedLandmark, ...prev];
          writeStorage(STORAGE_KEYS.landmarks, next);
          return next;
        });
      }
    },
    [],
  );

  /** Deletes an Indigene uploaded place from shared live state & localStorage */
  const deleteRouteContribution = useCallback((routeId: string) => {
    setRoutes((prev) => {
      const target = prev.find((rt) => rt.id === routeId);
      const next = prev.filter((rt) => rt.id !== routeId);
      writeStorage(STORAGE_KEYS.routes, next);

      if (target) {
        setLandmarks((lmPrev) => {
          const lmNext = lmPrev.filter(
            (lm) =>
              lm.id !== routeId.replace('rt-user-', 'lm-user-') &&
              !(
                lm.name === target.destinationLandmark &&
                lm.townId === target.townId &&
                lm.id.startsWith('lm-user-')
              ),
          );
          writeStorage(STORAGE_KEYS.landmarks, lmNext);
          return lmNext;
        });
      }
      return next;
    });

    setSavedRouteIds((prev) => {
      const next = prev.filter((id) => id !== routeId);
      writeStorage(STORAGE_KEYS.savedRoutes, next);
      return next;
    });

    setContributorMetrics((prev) => {
      const next = {
        ...prev,
        photosUploaded: Math.max(0, prev.photosUploaded - 1),
      };
      writeStorage(STORAGE_KEYS.contributorMetrics, next);
      return next;
    });
  }, []);

  const verifyLandmark = useCallback((id: string) => {
    setLandmarks((prev) =>
      prev.map((lm) =>
        lm.id === id
          ? {...lm, verifiedCount: lm.verifiedCount + 1, updatedAgo: 'Verified just now'}
          : lm,
      ),
    );
    setContributorMetrics((prev) => ({
      ...prev,
      helpfulVotes: prev.helpfulVotes + 1,
    }));
  }, []);

  const verifyFare = useCallback((id: string, updatedBy?: string) => {
    setFares((prev) =>
      prev.map((fare) =>
        fare.id === id
          ? {
              ...fare,
              verifications: fare.verifications + 1,
              lastUpdatedBy: updatedBy ?? fare.lastUpdatedBy,
            }
          : fare,
      ),
    );
    setContributorMetrics((prev) => ({
      ...prev,
      faresVerified: prev.faresVerified + 1,
    }));
  }, []);

  const updateFarePrices = useCallback(
    (
      id: string,
      mode: TransportMode,
      prices: {normal: number; rush: number; nightRain: number},
      updatedBy: string,
    ) => {
      setFares((prev) =>
        prev.map((fare) =>
          fare.id === id
            ? {
                ...fare,
                modes: {
                  ...fare.modes,
                  [mode]: prices,
                },
                verifications: fare.verifications + 1,
                lastUpdatedBy: updatedBy,
              }
            : fare,
        ),
      );
      setContributorMetrics((prev) => ({
        ...prev,
        faresVerified: prev.faresVerified + 1,
      }));
    },
    [],
  );

  const markRouteAccurate = useCallback((routeId: string) => {
    setRoutes((prev) =>
      prev.map((rt) =>
        rt.id === routeId
          ? {
              ...rt,
              accurateCount: rt.accurateCount + 1,
              lastVerified: 'Just now',
            }
          : rt,
      ),
    );
    setContributorMetrics((prev) => ({
      ...prev,
      helpfulVotes: prev.helpfulVotes + 1,
    }));
  }, []);

  const flagRoutePriceChanged = useCallback(
    (
      routeId: string,
      vehicle: TransportMode = 'keke',
      condition: FareCondition = 'normal',
    ) => {
      setRoutes((prev) =>
        prev.map((rt) =>
          rt.id === routeId
            ? {
                ...rt,
                priceChangedCount: rt.priceChangedCount + 1,
              }
            : rt,
        ),
      );

      const target = routes.find((r) => r.id === routeId);
      if (target) {
        const newFlag: PriceFlagItem = {
          id: `flag-live-${Date.now()}`,
          routeId: target.id,
          routeTitle: target.routeTitle,
          townId: target.townId,
          townName: target.townName,
          vehicle,
          condition,
          note: `Traveler flagged a recent ${vehicle} fare change during ${condition === 'nightRain' ? 'Night / Rain' : condition === 'rush' ? 'Rush Hour' : 'Normal hours'}.`,
          reportedAt: 'Just now',
          reporterLabel: 'Traveler flag',
          resolved: false,
        };
        setPriceFlags((prev) => [newFlag, ...prev]);
      }
    },
    [routes],
  );

  /** Indigene confirms or updates a route's fare range and resolves any pending flags for that route */
  const verifyOrUpdateRouteFare = useCallback(
    (
      routeId: string,
      updatedMode?: TransportMode,
      updatedConditions?: Record<FareCondition, FareRange>,
      flagIdToResolve?: string,
    ) => {
      setRoutes((prev) =>
        prev.map((rt) => {
          if (rt.id !== routeId) return rt;
          return {
            ...rt,
            lastVerified: 'Just now',
            accurateCount: rt.accurateCount + 1,
            fareRanges:
              updatedMode && updatedConditions
                ? {
                    ...rt.fareRanges,
                    [updatedMode]: updatedConditions,
                  }
                : rt.fareRanges,
          };
        }),
      );

      setPriceFlags((prev) =>
        prev.map((fl) =>
          fl.id === flagIdToResolve || fl.routeId === routeId
            ? {...fl, resolved: true}
            : fl,
        ),
      );

      setContributorMetrics((prev) => ({
        ...prev,
        faresVerified: prev.faresVerified + 1,
      }));
    },
    [],
  );

  const toggleSaveRouteOffline = useCallback((route: NavigationRoute) => {
    setSavedRouteIds((prev) => {
      const exists = prev.includes(route.id);
      if (exists) {
        return prev.filter((id) => id !== route.id);
      }
      void cacheRouteAssets(route);
      return [...prev, route.id];
    });
  }, []);

  const toggleOfflinePack = useCallback((packId: string) => {
    setSavedPacks((prev) =>
      prev.includes(packId) ? prev.filter((id) => id !== packId) : [...prev, packId],
    );
  }, []);

  const clearOfflinePacks = useCallback(() => {
    setSavedPacks([]);
    setSavedRouteIds([]);
    if (typeof window !== 'undefined' && 'caches' in window) {
      void window.caches.delete(ROUTE_CACHE_NAME).catch(() => {});
    }
  }, []);

  const storageSummary: OfflineStorageSummary = useMemo(() => {
    const packsKb = OFFLINE_PACKS.filter((p) => savedPacks.includes(p.id)).reduce(
      (sum, p) => sum + p.sizeKb,
      0,
    );
    const savedRoutesKb = routes
      .filter((rt) => savedRouteIds.includes(rt.id))
      .reduce(
        (sum, rt) =>
          sum + rt.thumbnailSizeKb + rt.steps.reduce((s, step) => s + step.imageSizeKb, 0),
        0,
      );
    const localPhotosKb = landmarks.reduce((sum, lm) => sum + lm.imageSizeKb, 0);
    const appShellKb = 240;
    const totalKb = packsKb + savedRoutesKb + localPhotosKb + appShellKb;
    const budgetKb = 10240;
    const percentUsed = Math.min(100, Math.round((totalKb / budgetKb) * 100));

    return {
      totalKb,
      budgetKb,
      percentUsed,
      packsCount: savedPacks.length,
      savedRoutesCount: savedRouteIds.length,
      landmarksCount: landmarks.length,
      faresCount: fares.length,
    };
  }, [savedPacks, savedRouteIds, routes, landmarks, fares]);

  const badgeInfo = useMemo(
    () => computeContributorBadge(contributorMetrics),
    [contributorMetrics],
  );

  const pendingFlags = useMemo(
    () => priceFlags.filter((f) => !f.resolved),
    [priceFlags],
  );

  return {
    landmarks,
    fares,
    routes,
    savedRouteIds,
    savedPacks,
    lowDataMode,
    setLowDataMode,
    priceFlags,
    pendingFlags,
    contributorMetrics,
    badgeInfo,
    addLandmark,
    addRouteContribution,
    updateRouteContribution,
    deleteRouteContribution,
    verifyLandmark,
    verifyFare,
    updateFarePrices,
    markRouteAccurate,
    flagRoutePriceChanged,
    verifyOrUpdateRouteFare,
    toggleSaveRouteOffline,
    toggleOfflinePack,
    clearOfflinePacks,
    storageSummary,
  };
}

export type AntilostStoreValue = ReturnType<typeof useAntilostStoreInternal>;

const AntilostStoreContext = createContext<AntilostStoreValue | null>(null);

export const AntilostStoreProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const store = useAntilostStoreInternal();
  return React.createElement(AntilostStoreContext.Provider, {value: store}, children);
};

export function useAntilostStore(): AntilostStoreValue {
  const ctx = useContext(AntilostStoreContext);
  if (!ctx) {
    throw new Error('useAntilostStore must be used inside AntilostStoreProvider');
  }
  return ctx;
}
