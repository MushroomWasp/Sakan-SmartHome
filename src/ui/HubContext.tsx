import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { SmartHomeFacade } from '../domain/SmartHomeFacade';

interface HubContextValue {
  hub: SmartHomeFacade;
  version: number;
  feedback: string | null;
  notifyFeedback: (msg: string) => void;
}

const HubContext = createContext<HubContextValue | null>(null);

export const HubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const hub = useMemo(() => new SmartHomeFacade(), []);
  const [version, setVersion] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    return hub.onChange(() => {
      setVersion((v) => v + 1);
    });
  }, [hub]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const notifyFeedback = (msg: string) => {
    setFeedback(msg);
  };

  return (
    <HubContext.Provider value={{ hub, version, feedback, notifyFeedback }}>
      {children}
    </HubContext.Provider>
  );
};

export function useHub(): HubContextValue {
  const ctx = useContext(HubContext);
  if (!ctx) throw new Error('useHub must be used within HubProvider');
  return ctx;
}

