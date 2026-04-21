import React, { createContext, useContext, useState, useCallback } from 'react';

const RouterContext = createContext(null);

export function RouterProvider({ children }) {
  const [route, setRoute] = useState('/login');

  const push = useCallback((path) => setRoute(path), []);

  return (
    <RouterContext.Provider value={{ route, push }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used within RouterProvider');
  return ctx;
}
