import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { BaseChartProps, ChartDataPoint, ChartSeries, getChartColor } from './types';

// ============================================
// Types
// ============================================

export interface BarChartProps<
  T extends ChartDataPoint = ChartDataPoint,
> extends BaseChartProps<T> {
  /** Bar series configuration */
  series: ChartSeries[];
  /** Stack bars on top of each other */
  stacked?: boolean;
  /** Horizontal bars */
  horizontal?: boolean;
  /** Bar corner radius */
  radius?: number | [number, number, number, number];
  /** Animate on mount */
  animate?: boolean;
  /** Bar size */
  barSize?: number;
  /** Color each bar differently (for single series) */
  colorByIndex?: boolean;
}

// ============================================
// Component
// ============================================

/**
 * Bar Chart component with Recharts
 *
 * @example
 * ```tsx
 * import { BarChart } from '@boilerplate/shared-frontend/charts';
 *
 * const data = [
 *   { name: 'Jan', value: 400 },
 *   { name: 'Feb', value: 300 },
 *   { name: 'Mar', value: 600 },
 * ];
 *
 * // Simple bar chart
 * <BarChart
 *   data={data}
 *   series={[{ dataKey: 'value', name: 'Sales' }]}
 *   xAxis={{ dataKey: 'name' }}
 * />
 *
 * // Stacked bar chart
 * <BarChart
 *   data={data}
 *   series={[
 *     { dataKey: 'online', name: 'Online' },
 *     { dataKey: 'offline', name: 'Offline' },
 *   ]}
 *   stacked
 *   xAxis={{ dataKey: 'month' }}
 * />
 * ```
 */
export function BarChart<T extends ChartDataPoint = ChartDataPoint>({
  data,
  series,
  config = {},
  xAxis = {},
  yAxis = {},
  tooltip = {},
  legend = {},
  grid = {},
  stacked = false,
  horizontal = false,
  radius = 0,
  animate = true,
  barSize,
  colorByIndex = false,
  className,
}: BarChartProps<T>) {
  const { height = 300, margin = { top: 5, right: 30, left: 20, bottom: 5 } } = config;

  const layout = horizontal ? 'vertical' : 'horizontal';

  // Build XAxis props conditionally to avoid undefined values
  const buildHorizontalXAxisProps = (): Record<string, unknown> => {
    const props: Record<string, unknown> = { type: 'number' };
    if (xAxis.tickFormatter) props['tickFormatter'] = xAxis.tickFormatter;
    if (xAxis.domain) props['domain'] = xAxis.domain;
    return props;
  };

  const buildHorizontalYAxisProps = (): Record<string, unknown> => {
    const props: Record<string, unknown> = { type: 'category' };
    const dataKey = yAxis.dataKey ?? xAxis.dataKey;
    if (dataKey) props['dataKey'] = dataKey;
    if (yAxis.tickFormatter) props['tickFormatter'] = yAxis.tickFormatter;
    return props;
  };

  const buildVerticalXAxisProps = (): Record<string, unknown> => {
    const props: Record<string, unknown> = {};
    if (xAxis.dataKey) props['dataKey'] = xAxis.dataKey;
    if (xAxis.tickFormatter) props['tickFormatter'] = xAxis.tickFormatter;
    if (xAxis.label) props['label'] = { value: xAxis.label, position: 'bottom' };
    return props;
  };

  const buildVerticalYAxisProps = (): Record<string, unknown> => {
    const props: Record<string, unknown> = {};
    if (yAxis.tickFormatter) props['tickFormatter'] = yAxis.tickFormatter;
    if (yAxis.label) props['label'] = { value: yAxis.label, angle: -90, position: 'left' };
    if (yAxis.domain) props['domain'] = yAxis.domain;
    if (yAxis.tickCount) props['tickCount'] = yAxis.tickCount;
    return props;
  };

  // Build Tooltip props conditionally
  const tooltipProps: Record<string, unknown> = {};
  if (tooltip.formatter) tooltipProps['formatter'] = tooltip.formatter;
  if (tooltip.labelFormatter) tooltipProps['labelFormatter'] = tooltip.labelFormatter;

  // Build Bar props conditionally
  const buildBarProps = (s: ChartSeries, seriesIndex: number): Record<string, unknown> => {
    const props: Record<string, unknown> = {
      key: s.dataKey,
      dataKey: s.dataKey,
      name: s.name ?? s.dataKey,
      fill: s.color ?? getChartColor(seriesIndex),
      fillOpacity: s.fillOpacity ?? 1,
      radius,
      isAnimationActive: animate,
    };
    if (stacked) props['stackId'] = 'stack';
    if (barSize !== undefined) props['barSize'] = barSize;
    return props;
  };

  return (
    <div className={className} style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={data} margin={margin} layout={layout}>
          {grid.show !== false && (
            <CartesianGrid
              strokeDasharray={grid.strokeDasharray ?? '3 3'}
              horizontal={grid.horizontal !== false}
              vertical={grid.vertical ?? false}
            />
          )}

          {horizontal ? (
            <>
              {xAxis.hide !== true && <XAxis {...buildHorizontalXAxisProps()} />}
              {yAxis.hide !== true && <YAxis {...buildHorizontalYAxisProps()} />}
            </>
          ) : (
            <>
              {xAxis.hide !== true && <XAxis {...buildVerticalXAxisProps()} />}
              {yAxis.hide !== true && <YAxis {...buildVerticalYAxisProps()} />}
            </>
          )}

          {tooltip.show !== false && <Tooltip {...tooltipProps} />}

          {legend.show !== false && (
            <Legend
              verticalAlign={legend.position === 'top' ? 'top' : 'bottom'}
              align={legend.align ?? 'center'}
            />
          )}

          {series.map((s, seriesIndex) => (
            <Bar key={s.dataKey} dataKey={s.dataKey} {...buildBarProps(s, seriesIndex)}>
              {colorByIndex &&
                data.map((_, index) => <Cell key={`cell-${index}`} fill={getChartColor(index)} />)}
            </Bar>
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}
