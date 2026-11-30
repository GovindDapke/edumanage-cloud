import React from 'react';

/**
 * Reusable pure-SVG Grouped / Single Bar Chart Card (SSR-safe, zero external chart lib).
 */
export function BarChartCard({
  title,
  subtitle,
  badge,
  data = [], // [{ label, primary, secondary?, primaryLabel?, secondaryLabel? }]
  primaryColor = '#0284c7',
  secondaryColor = '#f59e0b',
  primaryLegend = 'Collected',
  secondaryLegend = '',
  valuePrefix = '',
  height = 230,
}) {
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [Number(d.primary || 0), Number(d.secondary || 0)])
  );

  const hasSecondary = Boolean(secondaryLegend) || data.some((d) => d.secondary !== undefined);
  const viewWidth = Math.max(420, data.length * 92);
  const chartTop = 26;
  const chartBottom = height - 36;
  const chartHeight = Math.max(100, chartBottom - chartTop);
  const slotWidth = data.length > 0 ? (viewWidth - 40) / data.length : 100;

  return (
    <div className="erp-card dash-chart-card">
      <div className="erp-card-header" style={{ marginBottom: 8 }}>
        <div>
          <h3 className="erp-card-title" style={{ margin: 0 }}>{title}</h3>
          {subtitle && <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{subtitle}</div>}
        </div>
        {badge && <span className="erp-badge badge-blue">{badge}</span>}
      </div>

      {data.length === 0 ? (
        <div className="erp-empty-cell">No chart data available yet.</div>
      ) : (
        <>
          <div style={{ width: '100%', overflowX: 'auto', flex: 1, display: 'flex', alignItems: 'center' }}>
            <svg
              viewBox={`0 0 ${viewWidth} ${height}`}
              style={{ width: '100%', minWidth: Math.min(viewWidth, 340), height, display: 'block' }}
              role="img"
              aria-label={title}
            >
              {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                const y = chartBottom - chartHeight * frac;
                return (
                  <line
                    key={idx}
                    x1={20}
                    x2={viewWidth - 16}
                    y1={y}
                    y2={y}
                    stroke={frac === 0 ? '#cbd5e1' : '#f1f5f9'}
                    strokeWidth="1"
                  />
                );
              })}

              {data.map((d, idx) => {
                const centerX = 24 + idx * slotWidth + slotWidth / 2;
                const barW = hasSecondary ? Math.min(26, slotWidth * 0.3) : Math.min(38, slotWidth * 0.48);
                const gap = hasSecondary ? 5 : 0;

                const pVal = Number(d.primary || 0);
                const pH = Math.max(pVal > 0 ? 5 : 0, (pVal / maxVal) * chartHeight);
                const pX = hasSecondary ? centerX - barW - gap / 2 : centerX - barW / 2;
                const pY = chartBottom - pH;

                const sVal = Number(d.secondary || 0);
                const sH = Math.max(sVal > 0 ? 5 : 0, (sVal / maxVal) * chartHeight);
                const sX = centerX + gap / 2;
                const sY = chartBottom - sH;

                const shortLabel = d.label.length > 13 ? `${d.label.slice(0, 12)}…` : d.label;

                return (
                  <g key={d.label + idx}>
                    <rect x={pX} y={pY} width={barW} height={pH} rx={5} fill={primaryColor} />
                    <text
                      x={pX + barW / 2}
                      y={pY - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#0f172a"
                    >
                      {d.primaryLabel || `${valuePrefix}${pVal >= 1000 ? `${(pVal / 1000).toFixed(1)}k` : pVal}`}
                    </text>

                    {hasSecondary && (
                      <>
                        <rect x={sX} y={sY} width={barW} height={sH} rx={5} fill={secondaryColor} />
                        {sVal > 0 && (
                          <text
                            x={sX + barW / 2}
                            y={sY - 6}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fill="#92400e"
                          >
                            {d.secondaryLabel || `${valuePrefix}${sVal >= 1000 ? `${(sVal / 1000).toFixed(1)}k` : sVal}`}
                          </text>
                        )}
                      </>
                    )}

                    <text
                      x={centerX}
                      y={height - 10}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="600"
                      fill="#475569"
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="dash-chart-legend">
            <span className="dash-legend-item">
              <span className="dash-legend-dot" style={{ background: primaryColor }} />
              {primaryLegend}
            </span>
            {hasSecondary && secondaryLegend && (
              <span className="dash-legend-item">
                <span className="dash-legend-dot" style={{ background: secondaryColor }} />
                {secondaryLegend}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Reusable pure-SVG Donut Breakdown Card with large centered ring.
 */
export function DonutChartCard({
  title,
  subtitle,
  badge,
  centerValue,
  centerLabel,
  segments = [], // [{ label, value, color }]
}) {
  const total = segments.reduce((sum, s) => sum + Number(s.value || 0), 0);
  const size = 188;
  const half = size / 2;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="erp-card dash-chart-card">
      <div className="erp-card-header" style={{ marginBottom: 4 }}>
        <div>
          <h3 className="erp-card-title" style={{ margin: 0 }}>{title}</h3>
          {subtitle && <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{subtitle}</div>}
        </div>
        <span className="erp-badge badge-green">{badge || `${total} Total`}</span>
      </div>

      <div className="dash-donut-layout">
        <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
          <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={title}>
            <circle cx={half} cy={half} r={radius} fill="none" stroke="#f1f5f9" strokeWidth="22" />
            {total > 0 &&
              segments.map((seg, i) => {
                const val = Number(seg.value || 0);
                if (val <= 0) return null;
                const fraction = val / total;
                const dash = fraction * circumference;
                const offset = -cumulative * circumference;
                cumulative += fraction;
                return (
                  <circle
                    key={seg.label + i}
                    cx={half}
                    cy={half}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="22"
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                    transform={`rotate(-90 ${half} ${half})`}
                  />
                );
              })}
          </svg>
          <div className="dash-donut-center">
            <div className="dash-donut-value">{centerValue}</div>
            <div className="dash-donut-label">{centerLabel}</div>
          </div>
        </div>

        <div className="dash-donut-legend-list">
          {segments.map((seg) => {
            const val = Number(seg.value || 0);
            const pct = total > 0 ? Math.round((val / total) * 100) : 0;
            return (
              <div key={seg.label} className="dash-donut-legend-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="dash-legend-dot" style={{ background: seg.color }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{seg.label}</span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                  {val} <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 500 }}>({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="dash-chart-legend">
        {segments.map((seg) => (
          <span key={seg.label} className="dash-legend-item">
            <span className="dash-legend-dot" style={{ background: seg.color }} />
            {seg.label}: {seg.value}
          </span>
        ))}
      </div>
    </div>
  );
}
