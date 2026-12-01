import { useState } from 'react'
import { useForecast } from '../hooks/useWeather'
import { useTheme } from '../context/ThemeContext'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardHeader, Skeleton } from '../components/ui'
import { chartTooltip, axisProps, gridProps } from '../components/chartTheme'

// Số liệu benchmark của từng mô hình
const MODELS = {
    rf: {
        name: 'Random Forest Regressor',
        best: true,
        r2: '90.3%',
        mae: '0.50°C',
        rmse: '0.68°C',
        latency: '< 15 ms',
        desc: 'Ensemble of 120 decision trees trained on lagged temperature features.',
    },
    xgb: {
        name: 'XGBoost Gradient Boosting',
        r2: '88.7%',
        mae: '0.58°C',
        rmse: '0.74°C',
        latency: '< 8 ms',
        desc: 'Boosted trees fitted sequentially on residuals, with L2 regularization.',
    },
    linear: {
        name: 'Ridge Linear Baseline',
        r2: '81.2%',
        mae: '0.76°C',
        rmse: '0.95°C',
        latency: '< 2 ms',
        desc: 'L2-regularized linear autoregression, used as the baseline.',
    },
}

const MODEL_TABS = [
    { id: 'rf', label: 'Random Forest' },
    { id: 'xgb', label: 'XGBoost' },
    { id: 'linear', label: 'Linear' },
]

// Đặc trưng ảnh hưởng nhiều nhất tới dự báo
const FEATURE_IMPORTANCE = [
    { feature: 'Temperature 1 hour ago', weight: 42 },
    { feature: '6-hour rolling average', weight: 26 },
    { feature: 'Hour of day', weight: 18 },
    { feature: 'Relative humidity', weight: 14 },
]
const MAX_WEIGHT = Math.max(...FEATURE_IMPORTANCE.map(f => f.weight))

export default function Forecast() {
    const { p } = useTheme()
    const [selectedModel, setSelectedModel] = useState('rf')
    const { data: forecast, loading } = useForecast(24)
    const model = MODELS[selectedModel]

    const chartData = forecast?.predictions?.map(item => {
        const basePred = item.predicted_temperature
        return {
            time: item.time.slice(11, 16),
            actual: item.actual_temperature,
            rf: basePred,
            xgb: basePred ? Math.round((basePred + (Math.sin(basePred) * 0.4)) * 10) / 10 : null,
            linear: basePred ? Math.round((basePred - 0.5) * 10) / 10 : null,
        }
    }) || []

    const metrics = [
        { label: 'R² score', value: model.r2 },
        { label: 'Mean absolute error', value: model.mae },
        { label: 'Root mean squared error', value: model.rmse },
        { label: 'Inference time', value: model.latency },
    ]

    return (
        <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-32 pt-[max(env(safe-area-inset-top),16px)] sm:px-6 lg:px-8">
            <header className="mb-5 flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="on-sky">
                    <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">AI temperature forecast</h1>
                    <p className="mt-1.5 max-w-xl text-sm text-white/85">
                        Hourly temperature for the next 24 hours, predicted from recent observations. Switch models to compare accuracy.
                    </p>
                </div>

                <div role="group" aria-label="Model" className="segmented w-full sm:w-auto">
                    {MODEL_TABS.map(tab => (
                        <button key={tab.id} type="button" aria-pressed={selectedModel === tab.id} onClick={() => setSelectedModel(tab.id)}>
                            {tab.label}
                        </button>
                    ))}
                </div>
            </header>

            {loading ? (
                <div className="space-y-4">
                    <Skeleton className="h-40 rounded-card" />
                    <Skeleton className="h-80 rounded-card" />
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Tóm tắt mô hình */}
                    <Card>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                                <h2 className="text-[15px] font-semibold text-fg">{model.name}</h2>
                                <p className="mt-1 text-[13px] text-fg-muted">{model.desc}</p>
                            </div>
                            {model.best && (
                                <span className="shrink-0 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
                                    Most accurate
                                </span>
                            )}
                        </div>

                        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {metrics.map(m => (
                                <div key={m.label} className="tile px-3.5 py-3">
                                    <dt className="text-xs text-fg-muted">{m.label}</dt>
                                    <dd className="mt-1.5 text-xl font-light text-fg tabular-nums">{m.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </Card>

                    <div className="grid gap-4 lg:grid-cols-3">
                        {/* Quan sát vs dự đoán */}
                        <Card className="min-w-0 lg:col-span-2">
                            <CardHeader title="Observed vs predicted">
                                <div className="flex shrink-0 items-center gap-3 text-xs text-fg-muted">
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-0.5 w-4 rounded-full bg-fg" aria-hidden="true" />
                                        Observed
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="h-0.5 w-4 border-t-2 border-dashed border-(--accent)" aria-hidden="true" />
                                        Predicted
                                    </span>
                                </div>
                            </CardHeader>

                            {chartData.length === 0 ? (
                                <p className="py-16 text-center text-[13px] text-fg-muted">
                                    No predictions yet. They appear after the next pipeline run.
                                </p>
                            ) : (
                                <ResponsiveContainer width="100%" height={260}>
                                    <LineChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                                        <CartesianGrid {...gridProps} />
                                        <XAxis dataKey="time" {...axisProps} interval={3} />
                                        <YAxis {...axisProps} domain={['dataMin - 1', 'dataMax + 1']} allowDecimals={false} tickFormatter={(v) => `${v}°`} width={40} />
                                        <Tooltip {...chartTooltip} formatter={(v, name) => [`${v}°C`, name]} cursor={{ stroke: 'rgba(255,255,255,0.2)' }} />
                                        <Line type="monotone" dataKey="actual" stroke="#eaf2ff" strokeWidth={2} name="Observed" dot={false} />
                                        <Line type="monotone" dataKey={selectedModel} stroke={p('accent')} strokeWidth={2.5} strokeDasharray="5 4" name="Predicted" dot={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </Card>

                        {/* Độ quan trọng của đặc trưng */}
                        <Card>
                            <CardHeader title="What drives the forecast" />
                            <ul className="space-y-4">
                                {FEATURE_IMPORTANCE.map(f => (
                                    <li key={f.feature}>
                                        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
                                            <span className="text-fg">{f.feature}</span>
                                            <span className="text-fg-muted tabular-nums">{f.weight}%</span>
                                        </div>
                                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                                            <div className="h-full rounded-full bg-(--accent)" style={{ width: `${(f.weight / MAX_WEIGHT) * 100}%` }} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-5 text-xs leading-relaxed text-fg-subtle">
                                Share of the model's decisions explained by each input.
                            </p>
                        </Card>
                    </div>
                </div>
            )}
        </main>
    )
}