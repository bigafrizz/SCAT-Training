import React from 'react';
import { NavigationProvider, useAppNavigation } from './Navigation';
import { Sidebar } from './components/Sidebar';
import { ScatDashboard } from './pages/ScatDashboard';
import { ScatWorkspace } from './pages/ScatWorkspace';
import { ScatTraining } from './pages/ScatTraining';
import { Dashboard } from './pages/Dashboard';
import { Wizard } from './pages/Wizard';
import { Details } from './pages/Details';
import { SchemaView } from './pages/SchemaView';
import { Simulation } from './pages/Simulation';

const AppContent: React.FC = () => {
  const { screen } = useAppNavigation();

  // Render active page based on routing state
  const renderScreen = () => {
    switch (screen) {
      case 'scat-dashboard':
        return <ScatDashboard />;
      case 'scat-wizard':
        return <ScatWorkspace />;
      case 'scat-training':
        return <ScatTraining />;
      case 'dashboard':
        return <Dashboard />;
      case 'wizard':
        return <Wizard />;
      case 'details':
        return <Details />;
      case 'schema':
        return <SchemaView />;
      case 'simulation':
        return <Simulation />;
      default:
        return <ScatDashboard />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Screen Container */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {renderScreen()}
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <NavigationProvider>
      <AppContent />
    </NavigationProvider>
  );
};

export default App;
