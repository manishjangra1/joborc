'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Building2,
  Pencil,
  MoreVertical,
  Copy,
  Check,
  Trash2,
  FolderGit2,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { Organization } from './types';
import { cn } from '@/lib/utils';

interface OrgSummaryBarProps {
  organization: Organization;
  projectsCount: number;
  membersCount: number;
  isOwner: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function OrgSummaryBar({
  organization,
  projectsCount,
  membersCount,
  isOwner,
  onEdit,
  onDelete,
}: OrgSummaryBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'id' | 'slug' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  const handleCopy = (text: string, field: 'id' | 'slug') => {
    void navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1600);
  };

  return (
    <div className="flex flex-col gap-3 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
      {/* Identity info */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
          <Building2 className="h-5 w-5 text-fg-secondary" />
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-fg sm:text-base">
              {organization.name}
            </h2>
            <Badge variant="neutral" className="capitalize text-[10px] sm:text-[11px]">
              <ShieldCheck className="h-3 w-3 mr-1 text-fg-muted" />
              {organization.role || (isOwner ? 'Owner' : 'Member')}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
            <span className="font-mono text-[11px] text-fg-muted">slug:</span>
            <button
              type="button"
              onClick={() => handleCopy(organization.slug, 'slug')}
              className="group inline-flex items-center gap-1 font-mono text-[11px] text-fg hover:text-brand transition-colors"
              title="Click to copy slug"
            >
              <span>{organization.slug}</span>
              {copiedField === 'slug' ? (
                <Check className="h-3 w-3 text-emerald-500" />
              ) : (
                <Copy className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity text-fg-muted" />
              )}
            </button>

            <span className="text-border-strong hidden sm:inline">·</span>

            {/* Technical ID */}
            <button
              type="button"
              onClick={() => handleCopy(organization.id, 'id')}
              className="group inline-flex items-center gap-1 font-mono text-[11px] text-fg-muted hover:text-fg transition-colors"
              title="Click to copy Organization ID"
            >
              <span>id: {organization.id ? `${organization.id.slice(0, 8)}…` : '—'}</span>
              {copiedField === 'id' ? (
                <Check className="h-3 w-3 text-emerald-500" />
              ) : (
                <Copy className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Stats and actions */}
      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t border-border/50 sm:border-0">
        {/* Count chips */}
        <div className="flex items-center gap-2 text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg-secondary border border-border">
            <FolderGit2 className="h-3 w-3 text-fg-muted" />
            {projectsCount} {projectsCount === 1 ? 'project' : 'projects'}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-fg-secondary border border-border">
            <Users className="h-3 w-3 text-fg-muted" />
            {membersCount} {membersCount === 1 ? 'member' : 'members'}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            className="h-8 px-2.5 text-xs text-fg hover:bg-surface-elevated"
          >
            <Pencil className="h-3.5 w-3.5 mr-1 text-fg-muted" />
            Edit
          </Button>

          {/* Action dropdown menu */}
          <div className="relative" ref={menuRef}>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-fg-muted hover:text-fg hover:bg-surface-elevated"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Organization actions"
              aria-expanded={menuOpen}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>

            {menuOpen && (
              <div
                className="absolute right-0 z-50 mt-1 w-52 rounded-[var(--jobinn-radius-sm)] border border-border bg-surface py-1 shadow-[var(--jobinn-shadow-dropdown)] text-xs animate-in fade-in-50 zoom-in-95 duration-100"
                role="menu"
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-fg hover:bg-surface-elevated transition-colors"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit();
                  }}
                  role="menuitem"
                >
                  <Pencil className="h-3.5 w-3.5 text-fg-muted" />
                  Edit organization
                </button>

                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-fg hover:bg-surface-elevated transition-colors"
                  onClick={() => {
                    setMenuOpen(false);
                    handleCopy(organization.id, 'id');
                  }}
                  role="menuitem"
                >
                  <Copy className="h-3.5 w-3.5 text-fg-muted" />
                  Copy organization ID
                </button>

                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-fg hover:bg-surface-elevated transition-colors"
                  onClick={() => {
                    setMenuOpen(false);
                    handleCopy(organization.slug, 'slug');
                  }}
                  role="menuitem"
                >
                  <Copy className="h-3.5 w-3.5 text-fg-muted" />
                  Copy slug
                </button>

                {isOwner && (
                  <>
                    <div className="my-1 border-t border-border" role="separator" />
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-danger hover:bg-danger/10 transition-colors"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete();
                      }}
                      role="menuitem"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete organization
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
