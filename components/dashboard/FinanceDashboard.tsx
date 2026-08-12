'use client';

import StatBar from '@/components/ui/StatBar';
import type { FinanceOverview } from '@/lib/types';

interface FinanceDashboardProps {
  finance: FinanceOverview;
}

function formatEuro(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

type HealthStatus = 'GEZOND' | 'WAARSCHUWING' | 'KRITIEK';

function getHealthStatus(finance: FinanceOverview): { status: HealthStatus; color: string } {
  const remaining = finance.totalBudget - finance.totalSpent;
  const pct = (remaining / finance.totalBudget) * 100;
  if (pct > 40) return { status: 'GEZOND', color: '#34D399' };
  if (pct > 15) return { status: 'WAARSCHUWING', color: '#FB923C' };
  return { status: 'KRITIEK', color: '#F87171' };
}

export default function FinanceDashboard({ finance }: FinanceDashboardProps) {
  const remaining = finance.totalBudget - finance.totalSpent;
  const health = getHealthStatus(finance);

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full">
      <h2 className="font-[family-name:var(--font-title)] text-sm text-paars">
        ★ Financieel Overzicht ★
      </h2>

      {/* Status indicator */}
      <div className="flex items-center gap-3">
        <span className="font-[family-name:var(--font-game)] text-xl text-foreground/60">
          Status:
        </span>
        <span
          className="font-[family-name:var(--font-title)] text-xs px-3 py-1 rounded-[8px] border-2 text-white"
          style={{ backgroundColor: health.color, borderColor: health.color }}
        >
          {health.status}
        </span>
      </div>

      {/* Budget overview card */}
      <div className="rounded-[8px] border-2 border-paars/30 bg-wit p-4 space-y-3">
        <h3 className="font-[family-name:var(--font-game)] text-2xl text-foreground">
          Budget Overzicht
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <div className="font-[family-name:var(--font-game)] text-lg text-foreground/60">Totaal</div>
            <div className="font-[family-name:var(--font-game)] text-2xl text-foreground">
              {formatEuro(finance.totalBudget)}
            </div>
          </div>
          <div>
            <div className="font-[family-name:var(--font-game)] text-lg text-foreground/60">Uitgegeven</div>
            <div className="font-[family-name:var(--font-game)] text-2xl text-rood">
              {formatEuro(finance.totalSpent)}
            </div>
          </div>
          <div>
            <div className="font-[family-name:var(--font-game)] text-lg text-foreground/60">Resterend</div>
            <div className="font-[family-name:var(--font-game)] text-2xl text-groen">
              {formatEuro(remaining)}
            </div>
          </div>
        </div>
        <StatBar
          value={finance.totalSpent}
          max={finance.totalBudget}
          label="Budgetverbruik"
          color={health.color}
        />
      </div>

      {/* Burn rate */}
      <div className="rounded-[8px] border-2 border-oranje/30 bg-wit p-4">
        <div className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
          Burn Rate (per dag)
        </div>
        <div className="font-[family-name:var(--font-game)] text-3xl text-oranje">
          {formatEuro(finance.burnRate)}
        </div>
      </div>

      {/* Cost by department */}
      <div className="rounded-[8px] border-2 border-blauw/30 bg-wit p-4 space-y-3">
        <h3 className="font-[family-name:var(--font-game)] text-2xl text-foreground">
          Kosten per Afdeling
        </h3>
        {Object.entries(finance.costByDepartment).map(([dept, cost]) => {
          const maxCost = Math.max(...Object.values(finance.costByDepartment), 1);
          return (
            <div key={dept} className="space-y-1">
              <div className="flex items-center justify-between font-[family-name:var(--font-game)] text-lg">
                <span className="text-foreground capitalize">{dept.replace('_', ' ')}</span>
                <span className="text-foreground/60">{formatEuro(cost)}</span>
              </div>
              <div className="h-3 rounded-[4px] bg-foreground/5 overflow-hidden">
                <div
                  className="h-full rounded-[4px] bg-blauw transition-all"
                  style={{ width: `${(cost / maxCost) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Cost by AI provider */}
      <div className="rounded-[8px] border-2 border-roze/30 bg-wit p-4 space-y-3">
        <h3 className="font-[family-name:var(--font-game)] text-2xl text-foreground">
          Kosten per AI Provider
        </h3>
        {Object.entries(finance.costByProvider).map(([provider, cost]) => {
          const maxCost = Math.max(...Object.values(finance.costByProvider), 1);
          return (
            <div key={provider} className="space-y-1">
              <div className="flex items-center justify-between font-[family-name:var(--font-game)] text-lg">
                <span className="text-foreground capitalize">{provider}</span>
                <span className="text-foreground/60">{formatEuro(cost)}</span>
              </div>
              <div className="h-3 rounded-[4px] bg-foreground/5 overflow-hidden">
                <div
                  className="h-full rounded-[4px] bg-roze transition-all"
                  style={{ width: `${(cost / maxCost) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* API Calls */}
      <div className="rounded-[8px] border-2 border-groen/30 bg-wit p-4">
        <div className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
          Totaal API Calls
        </div>
        <div className="font-[family-name:var(--font-game)] text-3xl text-groen">
          {finance.apiCallsTotal.toLocaleString('nl-NL')}
        </div>
      </div>
    </div>
  );
}
