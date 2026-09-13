'use client';

import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { settingsCopy, SETTINGS_RELATED_LINKS } from '@/config/settings';
import { Terminal, Copy, Check, ArrowRight, ExternalLink, Code2 } from 'lucide-react';

export function DeveloperPanel() {
  const [copiedCli, setCopiedCli] = useState(false);

  const handleCopyCli = () => {
    void navigator.clipboard.writeText(settingsCopy.developer.cliSnippet);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* 1. CLI Authentication Card */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Terminal className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.developer.cliTitle}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.developer.cliDescription}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="space-y-2 max-w-xl">
            <span className="text-xs font-medium text-fg block">
              Log in via terminal
            </span>
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated/70 px-3.5 py-2.5 font-mono text-xs">
              <div className="flex items-center gap-2 text-fg">
                <span className="text-brand select-none">$</span>
                <span className="font-semibold">{settingsCopy.developer.cliSnippet}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopyCli}
                className="h-7 px-2 text-xs text-fg-muted hover:text-fg font-mono"
              >
                {copiedCli ? (
                  <span className="flex items-center gap-1 text-emerald-500">
                    <Check className="h-3 w-3" />
                    Copied
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Copy className="h-3 w-3" />
                    Copy
                  </span>
                )}
              </Button>
            </div>
            <p className="text-[11px] text-fg-muted leading-relaxed">
              This will authenticate your local machine using OAuth device flow and save credentials in <code className="font-mono bg-surface-elevated px-1 py-0.5 rounded">~/.joborc/config.json</code>.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 2. Related Workspace Settings Grid */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Code2 className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.developer.relatedTitle}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.developer.relatedDescription}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {SETTINGS_RELATED_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group relative flex flex-col justify-between rounded-lg border border-border bg-surface p-3.5 transition-all hover:border-brand/40 hover:bg-surface-elevated/40 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex h-8 w-8 items-center justify-center rounded border border-border bg-surface-elevated text-fg group-hover:border-brand/30">
                        <Icon className="h-4 w-4 text-fg-muted group-hover:text-brand transition-colors" />
                      </div>
                      <ArrowRight className="h-4 w-4 text-fg-muted opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-fg block group-hover:text-brand transition-colors">
                        {link.title}
                      </span>
                      <p className="text-[11px] text-fg-muted mt-0.5 leading-relaxed">
                        {link.description}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
