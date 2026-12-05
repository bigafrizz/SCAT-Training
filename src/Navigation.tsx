import React, { createContext, useContext, useState, useEffect } from 'react';

export type Screen =
  | 'scat-dashboard'
  | 'scat-wizard'
  | 'scat-training'
  | 'dashboard'
  | 'wizard'
  | 'details'
  | 'schema'
  | 'simulation';

interface NavigationContextType {
  screen: Screen;
  detailId: string | null;
  navigate: (screen: Screen, detailId?: string | null) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<Screen>('scat-training');
  const [detailId, setDetailId] = useState<string | null>(null);

  // Parse current URL hash
  const parseHash = () => {
    const hash = window.location.hash || '#scat-training';

    if (hash === '#scat-dashboard') {
      setScreen('scat-dashboard');
      setDetailId(null);
    } else if (hash === '#scat-wizard') {
      setScreen('scat-wizard');
      setDetailId(null);
    } else if (hash.startsWith('#scat-wizard/')) {
      const id = hash.replace('#scat-wizard/', '');
      setScreen('scat-wizard');
      setDetailId(id);
    } else if (hash === '#scat-training') {
      setScreen('scat-training');
      setDetailId(null);
    } else if (hash.startsWith('#scat-training/')) {
      const id = hash.replace('#scat-training/', '');
      setScreen('scat-training');
      setDetailId(id);
    } else if (hash === '#dashboard') {
      setScreen('dashboard');
      setDetailId(null);
    } else if (hash === '#wizard') {
      setScreen('wizard');
      setDetailId(null);
    } else if (hash.startsWith('#wizard/')) {
      const id = hash.replace('#wizard/', '');
      setScreen('wizard');
      setDetailId(id);
    } else if (hash === '#schema') {
      setScreen('schema');
      setDetailId(null);
    } else if (hash.startsWith('#details/')) {
      const id = hash.replace('#details/', '');
      setScreen('details');
      setDetailId(id);
    } else if (hash === '#simulation') {
      setScreen('simulation');
      setDetailId(null);
    } else if (hash.startsWith('#simulation/')) {
      const id = hash.replace('#simulation/', '');
      setScreen('simulation');
      setDetailId(id);
    } else {
      setScreen('scat-training');
      setDetailId(null);
    }
  };

  useEffect(() => {
    parseHash();
    const handleHashChange = () => {
      parseHash();
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (newScreen: Screen, id: string | null = null) => {
    let newHash = `#${newScreen}`;
    if (newScreen === 'details' && id) {
      newHash = `#details/${id}`;
    } else if (newScreen === 'simulation' && id) {
      newHash = `#simulation/${id}`;
    } else if (newScreen === 'wizard' && id) {
      newHash = `#wizard/${id}`;
    } else if (newScreen === 'scat-wizard' && id) {
      newHash = `#scat-wizard/${id}`;
    } else if (newScreen === 'scat-training' && id) {
      newHash = `#scat-training/${id}`;
    }

    window.location.hash = newHash;
  };

  return (
    <NavigationContext.Provider value={{ screen, detailId, navigate }}>
      {children}
    </NavigationContext.Provider>
  );
};

export const useAppNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useAppNavigation must be used within a NavigationProvider');
  }
  return context;
};
