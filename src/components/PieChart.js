import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import { Colors, Spacing, Radius } from '../theme';

/**
 * SVG Pie Chart component.
 * segments: [{ value: number, color: string, label: string }]
 */
function polarToCartesian(cx, cy, r, angleDeg) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

export default function PieChart({ segments, size = 160, innerRadius = 0 }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  if (total === 0) return null;

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;

  let currentAngle = 0;
  const paths = segments.map((seg) => {
    const sliceAngle = (seg.value / total) * 360;
    const pathData = describeArc(cx, cy, r, currentAngle, currentAngle + sliceAngle);
    currentAngle += sliceAngle;
    return { ...seg, pathData, percentage: (seg.value / total) * 100 };
  });

  // Donut hole
  if (innerRadius > 0) {
    paths.push({
      pathData: describeArc(cx, cy, innerRadius, 0, 360),
      fill: 'transparent',
    });
  }

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {paths.map((seg, i) => (
        <Path key={i} d={seg.pathData} fill={seg.color || '#ccc'} />
      ))}
      {innerRadius > 0 && (
        <G>
          <SvgText
            x={cx}
            y={cy - 8}
            textAnchor="middle"
            fontSize={28}
            fontWeight="700"
            fill={Colors.onSurface}
          >
            {Math.round(total / 1000)}k
          </SvgText>
          <SvgText
            x={cx}
            y={cy + 14}
            textAnchor="middle"
            fontSize={11}
            fill={Colors.onSurfaceVariant}
          >
            Tổng chi
          </SvgText>
        </G>
      )}
    </Svg>
  );
}

export function PieChartLegend({ segments }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  const sorted = [...segments].sort((a, b) => b.value - a.value);

  return (
    <View style={styles.legend}>
      {sorted.map((seg, i) => {
        const pct = total > 0 ? ((seg.value / total) * 100).toFixed(1) : '0';
        return (
          <View key={i} style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: seg.color }]} />
            <Text style={styles.legendLabel} numberOfLines={1}>
              {seg.label}
            </Text>
            <Text style={styles.legendValue}>{pct}%</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    gap: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: Colors.onSurface,
  },
  legendValue: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
  },
});
