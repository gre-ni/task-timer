import { useStats } from "../api/hooks";
import { StatTile } from "../components/StatTile";
import { ContributionGrid } from "../components/charts/ContributionGrid";
import { ProjectBars } from "../components/charts/ProjectBars";
import { formatTotal } from "../utils/time";

function dayWord(n: number): string {
  return `${n} day${n === 1 ? "" : "s"}`;
}

export function Stats() {
  const { data: stats, isLoading } = useStats();

  if (isLoading || !stats) {
    return <div className="text-muted text-sm py-10">Loading…</div>;
  }

  const activeDays = stats.days.filter((d) => d.seconds > 0).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Accumulated</h1>
        <p className="text-muted text-sm mt-1">
          Every day you put something in, however small.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
        <StatTile label="This week" value={formatTotal(stats.week_seconds)} />
        <StatTile label="This month" value={formatTotal(stats.month_seconds)} />
        <StatTile label="All time" value={formatTotal(stats.total_seconds)} />
        <StatTile
          label="Current streak"
          value={dayWord(stats.current_streak)}
          hint={
            stats.longest_streak > 0
              ? `Longest ${dayWord(stats.longest_streak)}`
              : undefined
          }
        />
      </div>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-sm font-medium">The past year</h2>
          <span className="text-[12px] text-faint">
            {dayWord(activeDays)} with something logged
          </span>
        </div>
        <ContributionGrid days={stats.days} />
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-sm font-medium">Where the time went</h2>
          {stats.best_day_seconds > 0 && (
            <span className="text-[12px] text-faint">
              Best day {formatTotal(stats.best_day_seconds)}
            </span>
          )}
        </div>
        <ProjectBars projects={stats.projects} />
      </section>
    </div>
  );
}
