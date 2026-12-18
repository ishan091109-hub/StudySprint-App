import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SubjectStat } from '../types/study';
import { formatDuration, formatHours } from '../utils/dateUtils';

interface SubjectChartProps {
  subjectStats: SubjectStat[];
  chartView: 'bar' | 'donut';
  onChangeChartView: (view: 'bar' | 'donut') => void;
  theme: 'light' | 'dark';
}

const EDITORIAL_PALETTE_LIGHT = [
  '#D66C42', // Burnt orange (primary)
  '#262923', // Dark charcoal
  '#89917D', // Sage olive
  '#5A6254', // Deep moss
  '#A88B68', // Warm ochre
  '#7B796F', // Stone gray
  '#C4855E', // Muted terracotta
];

const EDITORIAL_PALETTE_DARK = [
  '#E27A50', // Warm terracotta
  '#D5D1C4', // Archival bone
  '#9BA48E', // Light sage
  '#B89A72', // Sand ochre
  '#7E8A73', // Moss
  '#9C998E', // Warm stone
  '#CE8D68', // Clay
];

interface TooltipPayloadItem {
  payload: SubjectStat;
}

function CustomSubjectTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="border border-atelier-border bg-atelier-surface px-3.5 py-2.5 text-xs text-atelier-ink shadow-sm">
      <p className="font-serif text-sm font-semibold text-atelier-ink">{item.subject}</p>
      <div className="mt-1.5 space-y-1 font-mono tabular-nums text-[11px] text-atelier-muted">
        <p>
          Duration: <span className="font-medium text-atelier-ink">{formatDuration(item.totalMinutes)}</span> (
          {formatHours(item.totalHours, 2)}h)
        </p>
        <p>
          Share: <span className="font-medium text-atelier-ink">{Math.round(item.sharePercent)}%</span> of 7-day total
        </p>
        <p>
          Confidence:{' '}
          <span className="font-medium text-atelier-ink">{item.avgConfidence.toFixed(1)} / 5.0</span> (
          {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'})
        </p>
      </div>
    </div>
  );
}

export function SubjectChart({
  subjectStats,
  chartView,
  onChangeChartView,
  theme,
}: SubjectChartProps) {
  const palette = theme === 'dark' ? EDITORIAL_PALETTE_DARK : EDITORIAL_PALETTE_LIGHT;
  const axisColor = theme === 'dark' ? '#A9A69B' : '#5C5C54';
  const gridColor = theme === 'dark' ? '#3B3F36' : '#D8D2C5';

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
            02. Subject Allocation
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
            Rolling 7-Day Study Time by Subject
          </h2>
        </div>

        <div
          className="inline-flex border border-atelier-border bg-atelier-bg p-0.5"
          role="group"
          aria-label="Chart visualization style"
        >
          <button
            type="button"
            onClick={() => onChangeChartView('bar')}
            aria-pressed={chartView === 'bar'}
            className={`min-h-[34px] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
              chartView === 'bar'
                ? 'bg-atelier-dark text-[#F4F1E9]'
                : 'text-atelier-muted hover:text-atelier-ink'
            }`}
          >
            Bar
          </button>
          <button
            type="button"
            onClick={() => onChangeChartView('donut')}
            aria-pressed={chartView === 'donut'}
            className={`min-h-[34px] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
              chartView === 'donut'
                ? 'bg-atelier-dark text-[#F4F1E9]'
                : 'text-atelier-muted hover:text-atelier-ink'
            }`}
          >
            Donut
          </button>
        </div>
      </div>

      {subjectStats.length === 0 ? (
        <div className="flex min-h-[240px] flex-col items-center justify-center border border-dashed border-atelier-border bg-atelier-bg/50 p-6 text-center">
          <p className="font-serif text-lg text-atelier-ink">No sessions recorded in the last 7 days</p>
          <p className="mt-1 max-w-sm text-sm text-atelier-muted">
            Log a study session to plot hours per subject and compare your confidence ratings.
          </p>
        </div>
      ) : chartView === 'bar' ? (
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={subjectStats}
              layout="vertical"
              margin={{ top: 6, right: 20, left: 6, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="2 4" horizontal={false} stroke={gridColor} />
              <XAxis
                type="number"
                tick={{ fill: axisColor, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                tickFormatter={(val: number) => `${val}h`}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="subject"
                width={126}
                tick={{ fill: axisColor, fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
                tickFormatter={(value: string) =>
                  value.length > 16 ? `${value.slice(0, 15)}…` : value
                }
              />
              <Tooltip
                content={<CustomSubjectTooltip />}
                cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(32,34,30,0.04)' }}
              />
              <Bar dataKey="totalHours" radius={[0, 2, 2, 0]} maxBarSize={28}>
                {subjectStats.map((entry, idx) => (
                  <Cell key={entry.subject} fill={palette[idx % palette.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={subjectStats}
                  dataKey="totalMinutes"
                  nameKey="subject"
                  innerRadius={58}
                  outerRadius={96}
                  paddingAngle={2}
                  stroke="none"
                >
                  {subjectStats.map((entry, idx) => (
                    <Cell key={entry.subject} fill={palette[idx % palette.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomSubjectTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="divide-y divide-atelier-border border-t border-b border-atelier-border">
            {subjectStats.map((item, idx) => (
              <div key={item.subject} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0"
                    style={{ backgroundColor: palette[idx % palette.length] }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-atelier-ink">{item.subject}</span>
                </div>
                <div className="shrink-0 font-mono text-xs tabular-nums text-atelier-muted">
                  <span className="text-atelier-ink">{formatHours(item.totalHours, 1)}h</span> ·{' '}
                  {Math.round(item.sharePercent)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
