// src/components/chartTheme.js
// Style tooltip/axis dùng chung cho mọi biểu đồ Recharts
export const chartTooltip = {
    contentStyle: {
        background: 'rgba(8, 18, 36, 0.92)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 12,
        padding: '8px 12px',
        fontSize: 12,
        color: '#eaf2ff',
        boxShadow: '0 16px 40px -12px rgba(0, 0, 0, 0.6)',
    },
    labelStyle: { color: '#9db0c8', marginBottom: 4 },
    itemStyle: { color: '#eaf2ff', padding: 0 },
}

export const axisProps = {
    axisLine: false,
    tickLine: false,
    tick: { fill: '#9db0c8', fontSize: 11 },
}

export const gridProps = {
    vertical: false,
    stroke: 'rgba(255, 255, 255, 0.07)',
}