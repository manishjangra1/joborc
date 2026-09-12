import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'danger' | 'success' | 'brand';
  className?: string;
}

export function MetricCard({
  label,
  value,
  hint,
  tone = 'default',
  className,
}: MetricCardProps) {
  return (
    <Card className={cn(className)}>
      <CardContent className="space-y-2">
        <p className="text-sm text-fg-secondary">{label}</p>
        <p
          className={cn(
            'text-2xl font-semibold tracking-tight',
            tone === 'danger' && 'text-danger',
            tone === 'success' && 'text-success',
            tone === 'brand' && 'text-brand',
            tone === 'default' && 'text-fg',
          )}
        >
          {value}
        </p>
        {hint ? <p className="text-xs text-fg-muted">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
