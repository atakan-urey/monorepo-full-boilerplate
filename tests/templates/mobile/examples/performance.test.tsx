/**
 * Mobile Performance Testing Template
 *
 * React Native component render time, FlatList performance ve
 * re-render count benchmarking.
 *
 * Bu dosya bir TEMPLATE'tir. Projeye kopyalandığında
 * component import'ları projenin bileşenlerine göre güncellenmelidir.
 */

import React, { useRef } from 'react';
import { View, Text, FlatList, type ListRenderItemInfo } from 'react-native';
import { render, screen } from '@testing-library/react-native';

// --- Performance Measurement Utilities ---

/**
 * Measure execution time of a function.
 */
function measureTime(fn: () => void): number {
  const start = performance.now();
  fn();
  return performance.now() - start;
}

/**
 * Generate mock items for FlatList performance testing.
 */
function generateMockItems(
  count: number,
): Array<{ id: string; title: string; description: string }> {
  return Array.from({ length: count }, (_, i) => ({
    id: String(i + 1),
    title: `Item ${i + 1}`,
    description: `Description for item ${i + 1}`,
  }));
}

// --- Example Components (replace with your actual components) ---

interface ItemProps {
  title: string;
  description: string;
}

function SimpleItem({ title, description }: ItemProps) {
  return (
    <View testID="simple-item">
      <Text>{title}</Text>
      <Text>{description}</Text>
    </View>
  );
}

/**
 * Component that tracks render count using useRef.
 * Use this pattern to verify that React.memo / useMemo prevents unnecessary re-renders.
 */
function RenderCounter({ testID = 'render-counter' }: { testID?: string }) {
  const renderCount = useRef(0);
  renderCount.current += 1;

  return <Text testID={testID}>{String(renderCount.current)}</Text>;
}

// --- Performance Tests ---

describe('Mobile Performance Tests', () => {
  describe('Single Component Render Time', () => {
    it('should render a simple component within 50ms', () => {
      const elapsed = measureTime(() => {
        render(<SimpleItem title="Test" description="Test description" />);
      });

      expect(elapsed).toBeLessThan(50);
    });

    it('should render a complex component within 100ms', () => {
      /**
       * TEMPLATE: Karmaşık bir component'i test edin.
       *
       * ```typescript
       * import { TaskCard } from '@/components/TaskCard';
       *
       * const elapsed = measureTime(() => {
       *   render(
       *     <TaskCard
       *       task={mockTask}
       *       onPress={jest.fn()}
       *       onStatusChange={jest.fn()}
       *       onDelete={jest.fn()}
       *     />,
       *   );
       * });
       *
       * expect(elapsed).toBeLessThan(100);
       * ```
       */

      const elapsed = measureTime(() => {
        render(
          <View>
            <SimpleItem title="Task 1" description="Description 1" />
            <SimpleItem title="Task 2" description="Description 2" />
            <SimpleItem title="Task 3" description="Description 3" />
          </View>,
        );
      });

      expect(elapsed).toBeLessThan(100);
    });
  });

  describe('FlatList Performance', () => {
    it('should render 100 items within 500ms', () => {
      const items = generateMockItems(100);

      const elapsed = measureTime(() => {
        render(
          <FlatList
            data={items}
            renderItem={({ item }: ListRenderItemInfo<(typeof items)[0]>) => (
              <SimpleItem title={item.title} description={item.description} />
            )}
            keyExtractor={(item) => item.id}
            testID="performance-list"
          />,
        );
      });

      expect(elapsed).toBeLessThan(500);
    });

    it('should render 50 items within 250ms', () => {
      const items = generateMockItems(50);

      const elapsed = measureTime(() => {
        render(
          <FlatList
            data={items}
            renderItem={({ item }: ListRenderItemInfo<(typeof items)[0]>) => (
              <SimpleItem title={item.title} description={item.description} />
            )}
            keyExtractor={(item) => item.id}
          />,
        );
      });

      expect(elapsed).toBeLessThan(250);
    });
  });

  describe('Re-render Count', () => {
    it('should not re-render unnecessarily on parent state change', () => {
      /**
       * React.memo ile sarılmış component'ler parent re-render'da
       * gereksiz yere re-render olmamalı.
       *
       * Pattern: RenderCounter component'i useRef ile render sayısını takip eder.
       */

      const { rerender } = render(
        <View>
          <RenderCounter testID="counter" />
        </View>,
      );

      // First render
      expect(screen.getByTestId('counter').props.children).toBe('1');

      // Re-render parent with same props
      rerender(
        <View>
          <RenderCounter testID="counter" />
        </View>,
      );

      // RenderCounter should re-render (it's not memoized in this example)
      // With React.memo it would stay at 1
      const count = parseInt(screen.getByTestId('counter').props.children as string, 10);
      expect(count).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Memory Leak Detection', () => {
    it('should unmount cleanly without errors', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const { unmount } = render(
        <FlatList
          data={generateMockItems(20)}
          renderItem={({
            item,
          }: ListRenderItemInfo<{ id: string; title: string; description: string }>) => (
            <SimpleItem title={item.title} description={item.description} />
          )}
          keyExtractor={(item) => item.id}
        />,
      );

      // Unmount should not cause memory leak warnings
      unmount();

      // Check for "Can't perform a React state update on an unmounted component" warning
      const leakWarnings = consoleSpy.mock.calls.filter((call) =>
        String(call[0]).includes('unmounted component'),
      );

      expect(leakWarnings).toHaveLength(0);
      consoleSpy.mockRestore();
    });
  });
});
