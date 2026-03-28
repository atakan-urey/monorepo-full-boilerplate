import {
  LineChart as RechartsLineChart,
  Line,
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

export interface LineChartProps<
  T extends ChartDataPoint = ChartDataPoint,
> extends BaseChartProps<T> {
  /** Line series configuration */
  series: ChartSeries[];
  /** Line type */
  type?: 'linear' | 'monotone' | 'step' | 'stepBefore' | 'stepAfter';
  /** Show dots on lines */
  dots?: boolean;
  /** Animate on mount */
  animate?: boolean;
}

// ============================================
// Component
// ============================================

/**
 * Line Chart component with Recharts
 *
 * @example
 * ```tsx
 * import { LineChart } from '@boilerplate/shared-frontend/charts';
 *
 * const data = [
 *   { month: 'Jan', sales: 4000, revenue: 2400 },
 *   { month: 'Feb', sales: 3000, revenue: 1398 },
 *   { month: 'Mar', sales: 2000, revenue: 9800 },
 * ];
 *
 * <LineChart
 *   data={data}
 *   series={[
 *     { dataKey: 'sales', name: 'Sales', color: '#3b82f6' },
 *     { dataKey: 'revenue', name: 'Revenue', color: '#22c55e' },
 *   ]}
 *   xAxis={{ dataKey: 'month' }}
 * />
 * ```
 */
export function LineChart<T extends ChartDataPoint = ChartDataPoint>({
  data,
  series,
  config = {},
  xAxis = {},
  yAxis = {},
  tooltip = {},
  legend = {},
  grid = {},
  type = 'monotone',
  dots = true,
  animate = true,
  className,
}: LineChartProps<T>) {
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
        <RechartsLineChart data={data} margin={margin}>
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

          {series.map((s, index) => (
            <Line
              key={s.dataKey}
              type={type}
              dataKey={s.dataKey}
              name={s.name ?? s.dataKey}
              stroke={s.color ?? getChartColor(index)}
              strokeWidth={s.strokeWidth ?? 2}
              dot={dots}
              activeDot={{ r: 6 }}
              isAnimationActive={animate}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}
