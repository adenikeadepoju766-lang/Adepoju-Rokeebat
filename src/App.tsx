import {useEffect, useState} from 'react';
import {AuthProvider, useAuth} from './context/AuthContext';
import {AntilostStoreProvider} from './hooks/useAntilostStore';
import {OnboardingFlow} from './components/OnboardingFlow';
import {RoleSelection} from './components/RoleSelection';
import {AuthScreen} from './components/AuthScreen';
import {TravelerDashboard} from './components/TravelerDashboard';
import {IndigeneHub} from './components/IndigeneHub';

type EntryFlowStage = 'role' | 'auth' | null;

function AppRouter() {
  const {
    user,
    pendingRole,
    onboardingCompleted,
    completeOnboarding,
    resetOnboardingView,
    selectPendingRole,
  } = useAuth();

  // Explicit stage ensures completing/skipping onboarding ALWAYS walks through
  // Role Selection -> Authentication, even if a prior local session exists.
  const [flowStage, setFlowStage] = useState<EntryFlowStage>(null);

  useEffect(() => {
    window.scrollTo({top: 0, behavior: 'instant' as ScrollBehavior});
  }, [onboardingCompleted, pendingRole, user?.id, user?.role, flowStage]);

  // 1. Onboarding Flow (3 swipeable screens + Skip)
  if (!onboardingCompleted) {
    return (
      <OnboardingFlow
        onComplete={() => {
          completeOnboarding();
          setFlowStage('role');
        }}
        onSkip={() => {
          completeOnboarding();
          setFlowStage('role');
        }}
      />
    );
  }

  // 2. Role Selection (Traveler vs Indigene) before Authentication
  if (flowStage === 'role' || (!user && !pendingRole)) {
    return (
      <RoleSelection
        initialRole={pendingRole ?? user?.role ?? null}
        hasActiveSession={Boolean(user)}
        onSelectRole={(role) => {
          selectPendingRole(role);
          setFlowStage('auth');
        }}
        onReturnToApp={user ? () => setFlowStage(null) : undefined}
        onReplayOnboarding={resetOnboardingView}
      />
    );
  }

  // 3. Authentication Screen (Phone/Email Login & Signup + Role-Matched Quick Access)
  if (flowStage === 'auth' || !user) {
    const activeRole = pendingRole ?? user?.role ?? 'traveler';
    return (
      <AuthScreen
        role={activeRole}
        hasActiveSession={Boolean(user)}
        onChangeRole={() => setFlowStage('role')}
        onAuthSuccess={() => setFlowStage(null)}
        onReturnToApp={user ? () => setFlowStage(null) : undefined}
      />
    );
  }

  // 4. Strict Role-Based Rendering ("indigene" vs "traveler")
  if (user.role === 'indigene') {
    return <IndigeneHub key={`indigene-${user.id}`} />;
  }

  return <TravelerDashboard key={`traveler-${user.id}`} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AntilostStoreProvider>
        <AppRouter />
      </AntilostStoreProvider>
    </AuthProvider>
  );
}
