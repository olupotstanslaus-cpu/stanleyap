import React from 'react';

interface BarChartProps {
  data: { label: string; value: number }[];
  title: string;
}

const BarChart: React.FC<BarChartProps> = ({ data, title }) => {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md h-full flex flex-col justify-center items-center">
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-gray-500">No data available for this period.</p>
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d.value), 0);
  const chartHeight = 250;
  const barWidth = 30;
  const barMargin = 15;
  const chartWidth = data.length * (barWidth + barMargin);
  const yAxisLabels = [0, maxValue / 2, maxValue].map(val => Math.round(val));

  return (
    <div className="bg-white p-6 rounded-lg shadow-md h-full flex flex-col">
      <h3 className="text-lg font-semibold mb-4 text-gray-700">{title}</h3>
      <div className="flex-grow flex items-end overflow-x-auto">
        <svg width={chartWidth} height={chartHeight} className="overflow-visible">
          {/* Y-axis labels and lines */}
          {yAxisLabels.map((label, index) => {
            const y = chartHeight - (label / maxValue) * (chartHeight - 20);
            return (
              <g key={index}>
                <text x="-10" y={y + 5} textAnchor="end" className="text-xs fill-current text-gray-500">{`$${label}`}</text>
                <line x1="0" y1={y} x2={chartWidth} y2={y} strokeDasharray="2,2" className="stroke-current text-gray-200" />
              </g>
            );
          })}

          {/* Bars and X-axis labels */}
          {data.map((d, i) => {
            const barHeight = d.value > 0 ? (d.value / maxValue) * (chartHeight - 20) : 0;
            const x = i * (barWidth + barMargin);
            const y = chartHeight - barHeight;
            return (
              <g key={i} className="group">
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  className="fill-current text-blue-500 hover:text-blue-600 transition-colors"
                />
                <text x={x + barWidth / 2} y={chartHeight + 15} textAnchor="middle" className="text-xs fill-current text-gray-600">{d.label}</text>
                <text x={x + barWidth / 2} y={y - 5} textAnchor="middle" className="text-sm font-bold fill-current text-gray-700 opacity-0 group-hover:opacity-100 transition-opacity">
                    {`$${d.value.toFixed(2)}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default BarChart;
