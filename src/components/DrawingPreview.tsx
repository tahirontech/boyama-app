import React, { memo } from 'react';
import Svg, { G, Path } from 'react-native-svg';
import type { Drawing, Matrix } from '../assets/drawings/types';

export const matrixStr = (m?: Matrix) => (m ? `matrix(${m.join(' ')})` : undefined);

/** Boyasız/boyalı salt-okunur önizleme (galeri kartları için). */
export const DrawingPreview = memo(function DrawingPreview({
  drawing,
  fills,
  size,
}: {
  drawing: Drawing;
  fills?: Record<string, string>;
  size?: number;
}) {
  return (
    <Svg width={size ?? '100%'} height={size ?? '100%'} viewBox={drawing.viewBox} preserveAspectRatio="xMidYMid meet">
      {drawing.layers.map((l, i) => (
        <Path
          key={i}
          d={l.d}
          transform={matrixStr(l.transform)}
          fill={l.kind === 'region' ? fills?.[l.id] ?? l.fill : l.fill}
          fillRule={l.fillRule}
        />
      ))}
      <G>
        {drawing.lines.map((ln, i) => (
          <Path
            key={i}
            d={ln.d}
            transform={matrixStr(ln.transform)}
            fill="none"
            stroke={ln.stroke}
            strokeWidth={ln.strokeWidth}
            strokeLinejoin={ln.linejoin}
            strokeLinecap={ln.linecap}
          />
        ))}
      </G>
    </Svg>
  );
});
