import React, { createContext, useContext, useEffect, useState } from 'react';
import { applyTheme, type ThemeMode, type ContrastMode } from '@jobinn/tokens';

export interface ThemeContextValue {
  theme: ThemeMode;
  contrast: ContrastMode;
  setTheme: (theme: ThemeMode) => void;
  setContrast: (contrast: ContrastMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: ThemeMode;
  defaultContrast?: ContrastMode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'light',
  defaultContrast = 'standard',
}) => {
  const [theme, setThemeState] = useState<ThemeMode>(defaultTheme);
  const [contrast, setContrastState] = useState<ContrastMode>(defaultContrast);

  useEffect(() => {
    applyTheme({ mode: theme, contrast: contrast === 'more' ? 'more' : undefined });
  }, [theme, contrast]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mqlDark = window.matchMedia('(prefers-color-scheme: dark)');
    const mqlContrast = window.matchMedia('(prefers-contrast: more)');

    const handleSchemeChange = (e: MediaQueryListEvent) => {
      setThemeState((prev: ThemeMode) => (prev === 'light' && e.matches ? 'dark' : prev));
    };

    const handleContrastChange = (e: MediaQueryListEvent) => {
      setContrastState(e.matches ? 'more' : 'standard');
    };

    mqlDark.addEventListener('change', handleSchemeChange);
    mqlContrast.addEventListener('change', handleContrastChange);

    return () => {
      mqlDark.removeEventListener('change', handleSchemeChange);
      mqlContrast.removeEventListener('change', handleContrastChange);
    };
  }, []);

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
  };

  const setContrast = (newContrast: ContrastMode) => {
    setContrastState(newContrast);
  };

  const toggleTheme = () => {
    setThemeState((prev: ThemeMode) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, contrast, setTheme, setContrast, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      theme: 'light',
      contrast: 'standard',
      setTheme: () => {},
      setContrast: () => {},
      toggleTheme: () => {},
    };
  }
  return context;
}
