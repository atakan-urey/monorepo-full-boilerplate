import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { ChartConfig, TooltipConfig, LegendConfig, getChartColor } from './types';

// ============================================
// Types
// ============================================

export interface PieDataPoint {
  name: string;
  value: number;
  color?: string;
}

export interface PieChartProps {
  /** Chart data */
  data: PieDataPoint[];
  /** Chart configuration */
  config?: ChartConfig;
  /** Tooltip configuration */
  tooltip?: TooltipConfig;
  /** Legend configuration */
  legend?: LegendConfig;
  /** Show as donut chart */
  donut?: boolean;
  /** Inner radius for donut (0-1 or px) */
  innerRadius?: number | string;
  /** Outer radius (0-1 or px) */
  outerRadius?: number | string;
  /** Show labels on slices */
  labels?: boolean;
  /** Label type */
  labelType?: 'name' | 'value' | 'percent' | 'namePercent';
  /** Animate on mount */
  animate?: boolean;
  /** Padding angle between slices */
  paddingAngle?: number;
  /** Additional CSS class */
  className?: string;
}

// ============================================
// Label Renderer
// ============================================

interface LabelProps {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
  name?: string;
  value?: number;
}

const renderLabel =
  (type: PieChartProps['labelType']) =>
  ({
    cx = 0,
    cy = 0,
    midAngle = 0,
    outerRadius = 0,
    percent = 0,
    name = '',
    value = 0,
  }: LabelProps) => {
    const RADIAN = Math.PI / 180;
    const radius = outerRadius * 1.2;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    let label = '';
    switch (type) {
      case 'name':
        label = name;
        break;
      case 'value':
        label = value.toLocaleString();
        break;
      case 'percent':
        label = `${(percent * 100).toFixed(0)}%`;
        break;
      case 'namePercent':
        label = `${name} (${(percent * 100).toFixed(0)}%)`;
        break;
      default:
        label = `${(percent * 100).toFixed(0)}%`;
    }

    return (
      <text
        x={x}
        y={y}
        fill="#666"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        fontSize={12}
      >
        {label}
      </text>
    );
  };

// ============================================
// Component
// ============================================

/**
 * Pie/Donut Chart component with Recharts
 *
 * @example
 * ```tsx
 * import { PieChart } from '@boilerplate/shared-frontend/charts';
 *
 * const data = [
 *   { name: 'Desktop', value: 400 },
 *   { name: 'Mobile', value: 300 },
 *   { name: 'Tablet', value: 200 },
 * ];
 *
 * // Simple pie chart
 * <PieChart data={data} />
 *
 * // Donut chart with labels
 * <PieChart
 *   data={data}
 *   donut
 *   labels
 *   labelType="namePercent"
 * />
 * ```
 */
export function PieChart({
  data,
  config = {},
  tooltip = {},
  legend = {},
  donut = false,
  innerRadius = donut ? '60%' : 0,
  outerRadius = '80%',
  labels = false,
  labelType = 'percent',
  animate = true,
  paddingAngle = 0,
  className,
}: PieChartProps) {
  const { height = 300 } = config;

  return (
    <div className={className} style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            paddingAngle={paddingAngle}
            dataKey="value"
            nameKey="name"
            label={labels ? renderLabel(labelType) : false}
            labelLine={labels}
            isAnimationActive={animate}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color ?? getChartColor(index)} />
            ))}
          </Pie>

          {tooltip.show !== false && (
            <Tooltip
              formatter={
                (tooltip.formatter ??
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  ((value: number, name: string) => [value.toLocaleString(), name])) as any
              }
            />
          )}

          {legend.show !== false && (
            <Legend
              verticalAlign={legend.position === 'top' ? 'top' : 'bottom'}
              align={legend.align ?? 'center'}
            />
          )}
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
}
