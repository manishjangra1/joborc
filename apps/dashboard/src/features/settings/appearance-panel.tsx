'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { settingsCopy, SETTINGS_THEME_OPTIONS } from '@/config/settings';
import { Palette, Moon, Sun, Laptop, Check, Code2, Sliders, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AppearancePanel() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  // Interface preferences
  const [lineNumbers, setLineNumbers] = React.useState(true);
  const [compactDensity, setCompactDensity] = React.useState(false);
  const [highContrast, setHighContrast] = React.useState(false);
  const [prefFeedback, setPrefFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    setMounted(true);
    const storedLineNumbers = localStorage.getItem('joborc_pref_line_numbers');
    if (storedLineNumbers !== null) setLineNumbers(storedLineNumbers === 'true');

    const storedDensity = localStorage.getItem('joborc_pref_compact_density');
    if (storedDensity !== null) setCompactDensity(storedDensity === 'true');

    const storedContrast = localStorage.getItem('joborc_pref_high_contrast');
    if (storedContrast !== null) setHighContrast(storedContrast === 'true');
  }, []);

  const handleToggleLineNumbers = () => {
    const next = !lineNumbers;
    setLineNumbers(next);
    localStorage.setItem('joborc_pref_line_numbers', String(next));
    showFeedback('Code viewer preferences updated');
  };

  const handleToggleDensity = () => {
    const next = !compactDensity;
    setCompactDensity(next);
    localStorage.setItem('joborc_pref_compact_density', String(next));
    showFeedback('Table density preferences updated');
  };

  const handleToggleContrast = () => {
    const next = !highContrast;
    setHighContrast(next);
    localStorage.setItem('joborc_pref_high_contrast', String(next));
    showFeedback('Border contrast preferences updated');
  };

  const showFeedback = (msg: string) => {
    setPrefFeedback(msg);
    setTimeout(() => setPrefFeedback(null), 3000);
  };

  const currentTheme = mounted ? theme || resolvedTheme || 'dark' : 'dark';

  const themeIcons = {
    dark: Moon,
    light: Sun,
    system: Laptop,
  };

  return (
    <div className="space-y-6">
      {/* 1. Visual Theme Card */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Palette className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.appearance.title}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.appearance.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="space-y-2 max-w-2xl">
            <label className="block text-xs font-medium text-fg">
              {settingsCopy.appearance.themeLabel}
            </label>
            <p className="text-xs text-fg-muted">
              {settingsCopy.appearance.themeDescription}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
              {SETTINGS_THEME_OPTIONS.map((option) => {
                const Icon = themeIcons[option.value as keyof typeof themeIcons] || Moon;
                const isSelected = currentTheme === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTheme(option.value)}
                    className={cn(
                      'group relative flex flex-col items-start gap-3 rounded-[var(--joborc-radius-sm)] border p-3.5 text-left transition-all',
                      isSelected
                        ? 'border-brand/60 bg-surface-elevated shadow-sm ring-1 ring-brand/30'
                        : 'border-border bg-surface hover:border-border-hover hover:bg-surface-elevated/40'
                    )}
                  >
                    {/* Visual Preview Box */}
                    <div
                      className={cn(
                        'w-full h-16 rounded border flex flex-col p-1.5 gap-1 transition-colors',
                        option.value === 'dark'
                          ? 'bg-zinc-950 border-zinc-800'
                          : option.value === 'light'
                            ? 'bg-zinc-100 border-zinc-300'
                            : 'bg-gradient-to-r from-zinc-950 to-zinc-100 border-zinc-700'
                      )}
                    >
                      <div className="flex items-center gap-1">
                        <div className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
                        <div className="h-1.5 w-6 rounded bg-zinc-500/40" />
                      </div>
                      <div className="h-1.5 w-12 rounded bg-brand/50 mt-0.5" />
                      <div className="flex items-center gap-1 mt-auto">
                        <div className="h-2 w-full rounded bg-zinc-500/20" />
                      </div>
                    </div>

                    <div className="flex w-full items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Icon className={cn('h-4 w-4', isSelected ? 'text-brand' : 'text-fg-muted')} />
                        <span className="text-xs font-semibold text-fg">
                          {option.label}
                        </span>
                      </div>
                      {isSelected ? (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand/20 text-brand">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      ) : null}
                    </div>

                    <p className="text-[11px] text-fg-muted leading-relaxed">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Developer Console Preferences */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Sliders className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.appearance.editorOptionsTitle}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.appearance.editorOptionsDescription}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          {prefFeedback ? (
            <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-success/20 bg-success/10 p-2.5 text-xs text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{prefFeedback}</span>
            </div>
          ) : null}

          <div className="space-y-3 max-w-xl">
            {/* Toggle 1: Line Numbers */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-elevated/30 p-3">
              <div className="space-y-0.5">
                <span className="text-xs font-medium text-fg block">
                  {settingsCopy.appearance.lineNumbersLabel}
                </span>
                <span className="text-[11px] text-fg-muted block">
                  Display gutter line numbers in payload JSON viewer and attempt stack traces.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lineNumbers}
                onClick={handleToggleLineNumbers}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none',
                  lineNumbers ? 'bg-brand' : 'bg-surface-elevated border-border'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out',
                    lineNumbers ? 'translate-x-4' : 'translate-x-0'
                  )}
                />
              </button>
            </div>

            {/* Toggle 2: Table Density */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-elevated/30 p-3">
              <div className="space-y-0.5">
                <span className="text-xs font-medium text-fg block">
                  {settingsCopy.appearance.compactDensityLabel}
                </span>
                <span className="text-[11px] text-fg-muted block">
                  Reduces table cell padding to fit more queues, jobs, and workers on screen.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compactDensity}
                onClick={handleToggleDensity}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none',
                  compactDensity ? 'bg-brand' : 'bg-surface-elevated border-border'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out',
                    compactDensity ? 'translate-x-4' : 'translate-x-0'
                  )}
                />
              </button>
            </div>

            {/* Toggle 3: High Contrast Borders */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-elevated/30 p-3">
              <div className="space-y-0.5">
                <span className="text-xs font-medium text-fg block">
                  {settingsCopy.appearance.highContrastLabel}
                </span>
                <span className="text-[11px] text-fg-muted block">
                  Strengthens visual separation between cards and navigation sidebars.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={highContrast}
                onClick={handleToggleContrast}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none',
                  highContrast ? 'bg-brand' : 'bg-surface-elevated border-border'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out',
                    highContrast ? 'translate-x-4' : 'translate-x-0'
                  )}
                />
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
