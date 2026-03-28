import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { BaseChartProps, ChartDataPoint, ChartSeries, getChartColor } from './types';

// ============================================
// Types
// ============================================

export interface AreaChartProps<
  T extends ChartDataPoint = ChartDataPoint,
> extends BaseChartProps<T> {
  /** Area series configuration */
  series: ChartSeries[];
  /** Stack areas on top of each other */
  stacked?: boolean;
  /** Area type */
  type?: 'linear' | 'monotone' | 'step' | 'stepBefore' | 'stepAfter';
  /** Fill opacity (0-1) */
  fillOpacity?: number;
  /** Show gradient fill */
  gradient?: boolean;
  /** Animate on mount */
  animate?: boolean;
}

// ============================================
// Component
// ============================================

/**
 * Area Chart component with Recharts
 *
 * @example
 * ```tsx
 * import { AreaChart } from '@boilerplate/shared-frontend/charts';
 *
 * const data = [
 *   { month: 'Jan', sales: 4000, revenue: 2400 },
 *   { month: 'Feb', sales: 3000, revenue: 1398 },
 *   { month: 'Mar', sales: 2000, revenue: 9800 },
 * ];
 *
 * // Simple area chart
 * <AreaChart
 *   data={data}
 *   series={[{ dataKey: 'sales', name: 'Sales' }]}
 *   xAxis={{ dataKey: 'month' }}
 * />
 *
 * // Stacked area chart with gradient
 * <AreaChart
 *   data={data}
 *   series={[
 *     { dataKey: 'sales', name: 'Sales' },
 *     { dataKey: 'revenue', name: 'Revenue' },
 *   ]}
 *   stacked
 *   gradient
 *   xAxis={{ dataKey: 'month' }}
 * />
 * ```
 */
export function AreaChart<T extends ChartDataPoint = ChartDataPoint>({
  data,
  series,
  config = {},
  xAxis = {},
  yAxis = {},
  tooltip = {},
  legend = {},
  grid = {},
  stacked = false,
  type = 'monotone',
  fillOpacity = 0.3,
  gradient = false,
  animate = true,
  className,
}: AreaChartProps<T>) {
  const { height = 300, margin = { top: 5, right: 30, left: 20, bottom: 5 } } = config;

  // Build XAxis props conditionally to avoid undefined values
  const xAxisProps: Record<string, unknown> = {};
  if (xAxis.dataKey) xAxisProps['dataKey'] = xAxis.dataKey;
  if (xAxis.tickFormatter) xAxisProps['tickFormatter'] = xAxis.tickFormatter;
  if (xAxis.label) xAxisProps['label'] = { value: xAxis.label, position: 'bottom' };

  // Build YAxis props conditionally
  const yAxisProps: Record<string, unknown> = {};
  if (yAxis.tickFormatter) yAxisProps['tickFormatter'] = yAxis.tickFormatter;
  if (yAxis.label) yAxisProps['label'] = { value: yAxis.label, angle: -90, position: 'left' };
  if (yAxis.domain) yAxisProps['domain'] = yAxis.domain;
  if (yAxis.tickCount) yAxisProps['tickCount'] = yAxis.tickCount;

  // Build Tooltip props conditionally
  const tooltipProps: Record<string, unknown> = {};
  if (tooltip.formatter) tooltipProps['formatter'] = tooltip.formatter;
  if (tooltip.labelFormatter) tooltipProps['labelFormatter'] = tooltip.labelFormatter;

  return (
    <div className={className} style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsAreaChart data={data} margin={margin}>
          {gradient && (
            <defs>
              {series.map((s, index) => {
                const color = s.color ?? getChartColor(index);
                return (
                  <linearGradient
                    key={s.dataKey}
                    id={`gradient-${s.dataKey}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={color} stopOpacity={0.8} />
                    <stop offset="95%" stopColor={color} stopOpacity={0.1} />
                  </linearGradient>
                );
              })}
            </defs>
          )}

          {grid.show !== false && (
            <CartesianGrid
              strokeDasharray={grid.strokeDasharray ?? '3 3'}
              horizontal={grid.horizontal !== false}
              vertical={grid.vertical ?? false}
            />
          )}

          {xAxis.hide !== true && <XAxis {...xAxisProps} />}

          {yAxis.hide !== true && <YAxis {...yAxisProps} />}

          {tooltip.show !== false && <Tooltip {...tooltipProps} />}

          {legend.show !== false && (
            <Legend
              verticalAlign={legend.position === 'top' ? 'top' : 'bottom'}
              align={legend.align ?? 'center'}
            />
          )}

          {series.map((s, index) => {
            const color = s.color ?? getChartColor(index);
            const areaProps: Record<string, unknown> = {
              type,
              name: s.name ?? s.dataKey,
              stroke: color,
              strokeWidth: s.strokeWidth ?? 2,
              fill: gradient ? `url(#gradient-${s.dataKey})` : color,
              fillOpacity: gradient ? 1 : (s.fillOpacity ?? fillOpacity),
              isAnimationActive: animate,
            };
            if (stacked) areaProps['stackId'] = 'stack';
            return <Area key={s.dataKey} dataKey={s.dataKey} {...areaProps} />;
          })}
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  );
}
