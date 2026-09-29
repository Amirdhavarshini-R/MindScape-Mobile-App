import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import ToastContainer from '@/components/ToastContainer';
import Splash from '@/screens/Splash';
import Login from '@/screens/Login';
import Setup from '@/screens/Setup';
import Dashboard from '@/screens/Dashboard';
import MoodAssessment from '@/screens/MoodAssessment';
import Breathing from '@/screens/Breathing';
import Calendar from '@/screens/Calendar';
import Chatbot from '@/screens/Chatbot';
import Diary from '@/screens/Diary';
import Games from '@/screens/Games';
import Music from '@/screens/Music';
import Reports from '@/screens/Reports';
import SleepAssistant from '@/screens/SleepAssistant';
import SupportCircle from '@/screens/SupportCircle';
import type { ScreenName } from '@/lib/types';

function AppRoutes() {
  const { session, profile, loading } = useAuth();
  const [screen, setScreen] = useState<ScreenName>('dashboard');
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2200);
    return () => clearTimeout(timer);
  }, []);

  if (showSplash) return <Splash />;
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-3 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) return <Login />;
  if (profile && !profile.onboarding_complete) {
    return <Setup />;
  }

  const screens: Record<ScreenName, React.ReactNode> = {
    dashboard: <Dashboard onNavigate={setScreen} />,
    mood: <MoodAssessment onBack={() => setScreen('dashboard')} />,
    breathing: <Breathing onBack={() => setScreen('dashboard')} />,
    calendar: <Calendar onBack={() => setScreen('dashboard')} />,
    chatbot: <Chatbot onBack={() => setScreen('dashboard')} />,
    diary: <Diary onBack={() => setScreen('dashboard')} />,
    games: <Games onBack={() => setScreen('dashboard')} />,
    music: <Music onBack={() => setScreen('dashboard')} />,
    reports: <Reports onBack={() => setScreen('dashboard')} />,
    sleep: <SleepAssistant onBack={() => setScreen('dashboard')} />,
    support: <SupportCircle onBack={() => setScreen('dashboard')} />,
    setup: <Setup />,
    login: <Login />,
  };

  return (
    <div key={screen} className="animate-fadeIn">
      {screens[screen]}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <ToastContainer />
    </AuthProvider>
  );
}

export default App;
