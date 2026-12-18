import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {
  DisplayTheme,
  TOWN_NEIGHBORHOODS,
  UserRole,
  mapCityToTownId,
} from '../data/antilostData';

export interface AuthUser {
  id: string;
  role: UserRole;
  isGuest: boolean;
  identifier: string;
  identifierType: 'phone' | 'email' | 'guest';
  fullName: string;
  city: string;
  neighborhood?: string;
  createdAt: string;
}

interface StoredAccount {
  user: AuthUser;
  /** Lightweight client-only demo hash; swap for Firebase/Supabase Auth in Step 3 */
  passHash: string;
}

export interface SignUpPayload {
  role: UserRole;
  identifierType: 'phone' | 'email';
  identifier: string;
  password: string;
  fullName: string;
  city: string;
  neighborhood?: string;
}

export interface ProfileUpdatePayload {
  fullName?: string;
  city?: string;
  neighborhood?: string;
  role?: UserRole;
}

interface AuthContextValue {
  user: AuthUser | null;
  pendingRole: UserRole | null;
  onboardingCompleted: boolean;
  theme: DisplayTheme;
  setTheme: (theme: DisplayTheme) => void;
  realOnline: boolean;
  simulatedOffline: boolean;
  isEffectiveOnline: boolean;
  toggleSimulatedOffline: () => void;
  completeOnboarding: () => void;
  resetOnboardingView: () => void;
  selectPendingRole: (role: UserRole) => void;
  signUp: (payload: SignUpPayload) => {ok: boolean; error?: string};
  signIn: (
    identifier: string,
    password: string,
    selectedRole?: UserRole,
  ) => {ok: boolean; error?: string};
  continueAsGuest: (city?: string) => void;
  continueAsDemoIndigene: (city?: string, neighborhood?: string) => void;
  switchRoleDemo: () => void;
  updateProfile: (updates: ProfileUpdatePayload) => void;
  logout: () => void;
}

const KEYS = {
  session: 'antilost_auth_session_v2',
  accounts: 'antilost_mock_accounts_v2',
  pendingRole: 'antilost_user_role',
  onboarding: 'antilost_onboarding_completed',
  theme: 'antilost_display_theme_v1',
  simOffline: 'antilost_simulate_offline_v1',
};

function normalizeRole(raw: string | null): UserRole | null {
  if (raw === 'traveler') return 'traveler';
  if (raw === 'indigene' || raw === 'contributor') return 'indigene';
  return null;
}

function simpleClientHash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return `h_${(hash >>> 0).toString(16)}`;
}

function normalizeIdentifier(raw: string, type: 'phone' | 'email'): string {
  const trimmed = raw.trim();
  if (type === 'email') return trimmed.toLowerCase();
  return trimmed.replace(/[\s()-]/g, '');
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(KEYS.onboarding) === 'true';
    } catch {
      return false;
    }
  });

  const [pendingRole, setPendingRole] = useState<UserRole | null>(() => {
    try {
      return normalizeRole(localStorage.getItem(KEYS.pendingRole));
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = readJson<AuthUser | null>(KEYS.session, null);
    if (!stored) return null;
    return {
      ...stored,
      role: normalizeRole(stored.role) ?? 'traveler',
    };
  });

  const [theme, setThemeState] = useState<DisplayTheme>(() => {
    try {
      const saved = localStorage.getItem(KEYS.theme);
      if (saved === 'daylight' || saved === 'high-contrast' || saved === 'dark') {
        return saved;
      }
      return 'daylight';
    } catch {
      return 'daylight';
    }
  });

  const [realOnline, setRealOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(() => {
    try {
      return localStorage.getItem(KEYS.simOffline) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleOnline = () => setRealOnline(true);
    const handleOffline = () => setRealOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const toggleSimulatedOffline = useCallback(() => {
    setSimulatedOffline((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(KEYS.simOffline, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const isEffectiveOnline = realOnline && !simulatedOffline;

  // Sync theme classes cleanly onto <html> and update PWA theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'hc');
    if (theme === 'dark') root.classList.add('dark');
    if (theme === 'high-contrast') root.classList.add('hc');

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        theme === 'dark' ? '#161412' : theme === 'high-contrast' ? '#FFFFFF' : '#FBF8F3',
      );
    }

    try {
      localStorage.setItem(KEYS.theme, theme);
    } catch {
      // Ignore storage quota issues
    }
  }, [theme]);

  const setTheme = useCallback((next: DisplayTheme) => {
    setThemeState(next);
  }, []);

  const persistSession = useCallback((nextUser: AuthUser | null) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        localStorage.setItem(KEYS.session, JSON.stringify(nextUser));
        localStorage.setItem(KEYS.pendingRole, nextUser.role);
        localStorage.setItem(KEYS.onboarding, 'true');
      } else {
        localStorage.removeItem(KEYS.session);
      }
    } catch {
      // Ignore
    }
  }, []);

  const completeOnboarding = useCallback(() => {
    setOnboardingCompleted(true);
    try {
      localStorage.setItem(KEYS.onboarding, 'true');
    } catch {
      // Ignore
    }
  }, []);

  const resetOnboardingView = useCallback(() => {
    setOnboardingCompleted(false);
  }, []);

  const selectPendingRole = useCallback((role: UserRole) => {
    setPendingRole(role);
    setOnboardingCompleted(true);
    try {
      localStorage.setItem(KEYS.pendingRole, role);
      localStorage.setItem(KEYS.onboarding, 'true');
    } catch {
      // Ignore
    }
  }, []);

  const signUp = useCallback(
    (payload: SignUpPayload): {ok: boolean; error?: string} => {
      const cleanId = normalizeIdentifier(payload.identifier, payload.identifierType);
      if (!cleanId) {
        return {ok: false, error: 'Please enter a valid phone number or email.'};
      }
      if (payload.password.trim().length < 6) {
        return {ok: false, error: 'Password must be at least 6 characters.'};
      }
      if (!payload.fullName.trim()) {
        return {ok: false, error: 'Please enter your name.'};
      }
      if (!payload.city.trim()) {
        return {ok: false, error: 'Please choose your city or town.'};
      }
      if (payload.role === 'indigene' && !payload.neighborhood?.trim()) {
        return {
          ok: false,
          error: 'Please add your primary neighborhood so local uploads are tagged accurately.',
        };
      }

      const accounts = readJson<StoredAccount[]>(KEYS.accounts, []);
      const exists = accounts.some(
        (acc) => acc.user.identifier.toLowerCase() === cleanId.toLowerCase(),
      );
      if (exists) {
        return {
          ok: false,
          error: 'An account with that phone or email already exists. Try logging in instead.',
        };
      }

      const newUser: AuthUser = {
        id: `usr_${Date.now()}`,
        role: payload.role,
        isGuest: false,
        identifier: cleanId,
        identifierType: payload.identifierType,
        fullName: payload.fullName.trim(),
        city: payload.city.trim(),
        neighborhood:
          payload.role === 'indigene' ? payload.neighborhood?.trim() : undefined,
        createdAt: new Date().toISOString(),
      };

      const nextAccounts: StoredAccount[] = [
        ...accounts,
        {user: newUser, passHash: simpleClientHash(payload.password)},
      ];

      try {
        localStorage.setItem(KEYS.accounts, JSON.stringify(nextAccounts));
      } catch {
        // Continue with session even if account registry write fails
      }

      setPendingRole(newUser.role);
      setOnboardingCompleted(true);
      persistSession(newUser);
      return {ok: true};
    },
    [persistSession],
  );

  const signIn = useCallback(
    (
      rawIdentifier: string,
      password: string,
      selectedRole?: UserRole,
    ): {ok: boolean; error?: string} => {
      const trimmed = rawIdentifier.trim();
      if (!trimmed || !password) {
        return {ok: false, error: 'Enter your phone or email and password.'};
      }
      const isEmail = trimmed.includes('@');
      const normalized = normalizeIdentifier(trimmed, isEmail ? 'email' : 'phone');

      const accounts = readJson<StoredAccount[]>(KEYS.accounts, []);
      const found = accounts.find(
        (acc) => acc.user.identifier.toLowerCase() === normalized.toLowerCase(),
      );

      if (!found || found.passHash !== simpleClientHash(password)) {
        return {
          ok: false,
          error:
            'No matching local account found. Double-check your details or create a quick account.',
        };
      }

      const resolvedRole = selectedRole ?? found.user.role;
      const defaultArea =
        TOWN_NEIGHBORHOODS[mapCityToTownId(found.user.city)]?.[0] ?? 'Tanke';
      const resolvedUser: AuthUser = {
        ...found.user,
        role: resolvedRole,
        neighborhood:
          resolvedRole === 'indigene'
            ? found.user.neighborhood || defaultArea
            : found.user.neighborhood,
      };

      if (resolvedRole !== found.user.role) {
        const nextAccounts = accounts.map((acc) =>
          acc.user.id === resolvedUser.id ? {...acc, user: resolvedUser} : acc,
        );
        try {
          localStorage.setItem(KEYS.accounts, JSON.stringify(nextAccounts));
        } catch {
          // Ignore
        }
      }

      setPendingRole(resolvedUser.role);
      setOnboardingCompleted(true);
      persistSession(resolvedUser);
      return {ok: true};
    },
    [persistSession],
  );

  const continueAsGuest = useCallback(
    (city = 'Ilorin') => {
      const guestUser: AuthUser = {
        id: `guest_${Date.now()}`,
        role: 'traveler',
        isGuest: true,
        identifier: 'Offline Guest Session',
        identifierType: 'guest',
        fullName: 'Guest Traveler',
        city,
        createdAt: new Date().toISOString(),
      };
      setPendingRole('traveler');
      setOnboardingCompleted(true);
      persistSession(guestUser);
    },
    [persistSession],
  );

  const continueAsDemoIndigene = useCallback(
    (city = 'Ilorin', neighborhood?: string) => {
      const cleanCity = city.trim() || 'Ilorin';
      const defaultArea = TOWN_NEIGHBORHOODS[mapCityToTownId(cleanCity)]?.[0] ?? 'Tanke';
      const demoIndigene: AuthUser = {
        id: `indigene_demo_${Date.now()}`,
        role: 'indigene',
        isGuest: false,
        identifier: 'Local Contributor Demo',
        identifierType: 'guest',
        fullName: 'Sadiq Adeyemi',
        city: cleanCity,
        neighborhood: neighborhood?.trim() || defaultArea,
        createdAt: new Date().toISOString(),
      };
      setPendingRole('indigene');
      setOnboardingCompleted(true);
      persistSession(demoIndigene);
    },
    [persistSession],
  );

  const switchRoleDemo = useCallback(() => {
    if (!user) return;
    const nextRole: UserRole = user.role === 'indigene' ? 'traveler' : 'indigene';
    const defaultArea = TOWN_NEIGHBORHOODS[mapCityToTownId(user.city)]?.[0] ?? 'Tanke';
    const updatedUser: AuthUser = {
      ...user,
      role: nextRole,
      neighborhood:
        nextRole === 'indigene'
          ? user.neighborhood || defaultArea
          : user.neighborhood,
    };

    if (!updatedUser.isGuest) {
      const accounts = readJson<StoredAccount[]>(KEYS.accounts, []);
      const nextAccounts = accounts.map((acc) =>
        acc.user.id === updatedUser.id ? {...acc, user: updatedUser} : acc,
      );
      try {
        localStorage.setItem(KEYS.accounts, JSON.stringify(nextAccounts));
      } catch {
        // Ignore
      }
    }

    setPendingRole(nextRole);
    persistSession(updatedUser);
  }, [user, persistSession]);

  const updateProfile = useCallback(
    (updates: ProfileUpdatePayload) => {
      if (!user) return;
      const updatedUser: AuthUser = {
        ...user,
        fullName: updates.fullName?.trim() || user.fullName,
        city: updates.city?.trim() || user.city,
        role: updates.role ?? user.role,
        neighborhood:
          updates.neighborhood !== undefined
            ? updates.neighborhood.trim() || undefined
            : user.neighborhood,
      };

      // Also update stored local account if not a guest
      if (!updatedUser.isGuest) {
        const accounts = readJson<StoredAccount[]>(KEYS.accounts, []);
        const nextAccounts = accounts.map((acc) =>
          acc.user.id === updatedUser.id ? {...acc, user: updatedUser} : acc,
        );
        try {
          localStorage.setItem(KEYS.accounts, JSON.stringify(nextAccounts));
        } catch {
          // Ignore
        }
      }

      setPendingRole(updatedUser.role);
      persistSession(updatedUser);
    },
    [user, persistSession],
  );

  const logout = useCallback(() => {
    setPendingRole(null);
    try {
      localStorage.removeItem(KEYS.pendingRole);
    } catch {
      // Ignore
    }
    persistSession(null);
  }, [persistSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        pendingRole,
        onboardingCompleted,
        theme,
        realOnline,
        simulatedOffline,
        isEffectiveOnline,
        toggleSimulatedOffline,
        setTheme,
        completeOnboarding,
        resetOnboardingView,
        selectPendingRole,
        signUp,
        signIn,
        continueAsGuest,
        continueAsDemoIndigene,
        switchRoleDemo,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
