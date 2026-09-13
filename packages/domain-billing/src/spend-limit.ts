/**
 * @joborc/domain-billing — Spend Limit Entity
 */

export class SpendLimit {
  constructor(
    public readonly organizationId: string,
    public monthlySpendCapCents: number | null,
    public overageEnabled: boolean = true,
    public mode: 'hard_stop' | 'alert_only' = 'hard_stop',
    public updatedAt: Date = new Date()
  ) { }

  update(capCents: number | null, overageEnabled = true, mode: 'hard_stop' | 'alert_only' = 'hard_stop'): void {
    this.monthlySpendCapCents = capCents;
    this.overageEnabled = overageEnabled;
    this.mode = mode;
    this.updatedAt = new Date();
  }
}
