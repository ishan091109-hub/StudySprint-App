import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DailyStudyPoint } from '../types/study';
import { formatDuration, formatHours } from '../utils/dateUtils';

interface DailyConsistencyChartProps {
  dailySeries: DailyStudyPoint[];
  theme: 'light' | 'dark';
}

interface DailyTooltipPayload {
  payload: DailyStudyPoint;
}

function DailyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: DailyTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  return (
    <div className="border border-atelier-border bg-atelier-surface px-3 py-2 text-xs text-atelier-ink shadow-sm">
      <p className="font-serif text-sm font-semibold">
        {pt.dayShort}, {pt.dateShort}
      </p>
      <p className="mt-1 font-mono tabular-nums text-[11px] text-atelier-muted">
        {pt.totalMinutes > 0
          ? `${formatDuration(pt.totalMinutes)} (${formatHours(pt.totalHours, 1)}h) · ${pt.sessionCount} ${pt.sessionCount === 1 ? 'session' : 'sessions'}`
          : 'No study sessions recorded'}
      </p>
    </div>
  );
}

export function DailyConsistencyChart({ dailySeries, theme }: DailyConsistencyChartProps) {
  const axisColor = theme === 'dark' ? '#A9A69B' : '#5C5C54';
  const gridColor = theme === 'dark' ? '#3B3F36' : '#D8D2C5';
  const accentFill = theme === 'dark' ? '#E27A50' : '#D66C42';
  const barFill = theme === 'dark' ? '#9BA48E' : '#262923';
  const emptyFill = theme === 'dark' ? '#31352D' : '#DED9CD';

  const maxMinutes = Math.max(...dailySeries.map((d) => d.totalMinutes), 0);

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dailySeries} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="2 4" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="dayShort"
            tick={{ fill: axisColor, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
            axisLine={{ stroke: gridColor }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: axisColor, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
            tickFormatter={(val: number) => `${val}h`}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<DailyTooltip />}
            cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(32,34,30,0.04)' }}
          />
          <Bar dataKey="totalHours" radius={[2, 2, 0, 0]} maxBarSize={38}>
            {dailySeries.map((entry, idx) => {
              const isToday = idx === dailySeries.length - 1;
              const isPeak = maxMinutes > 0 && entry.totalMinutes === maxMinutes;
              const fill =
                entry.totalMinutes === 0
                  ? emptyFill
                  : isToday || isPeak
                    ? accentFill
                    : barFill;
              return <Cell key={entry.date} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
