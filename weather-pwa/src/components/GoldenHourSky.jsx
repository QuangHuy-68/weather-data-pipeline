// src/components/GoldenHourSky.jsx
// Bầu trời "giờ vàng": dải màu khí quyển nhiều tầng, mặt trời chạm đồi với quầng sáng,
// tia nắng mảnh tan dần, mây dải mỏng bắt nắng ở mặt dưới, ba lớp đồi mờ dần theo
// phối cảnh khí quyển. Bình minh: sao Mai + sương sớm. Hoàng hôn: sao Hôm + chim về tổ.

const SCENES = {
    sunrise: {
        sky: 'linear-gradient(to bottom, #1b2a5c 0%, #3d4a8f 17%, #8a7bc4 36%, #e7a2c0 54%, #ffc9a3 68%, #ffe3a8 78%, #fff0d2 100%)',
        sunX: 27,
        sunCore: '#fffbf2',
        sunEdge: '#ffe0b0',
        bloom: 'rgba(255, 226, 180, 0.75)',
        halo: 'rgba(255, 214, 170, 0.5)',
        horizonGlow: 'rgba(255, 205, 170, 0.65)',
        rays: 'rgba(255, 244, 220, 0.07)',
        cloudLit: 'rgba(255, 208, 218, 0.95)',
        cloudShade: 'rgba(132, 112, 186, 0.5)',
        hills: [
            ['#c8b2d6', '#b39fcb'], // xa nhất
            ['#9a88bd', '#7c6ca6'], // xa
            ['#463f72', '#2a2550'], // gần
        ],
        bird: '#2e2650',
        star: { x: 38, y: 9 },
    },
    sunset: {
        sky: 'linear-gradient(to bottom, #1a1442 0%, #3b1f5e 17%, #8e3a6e 35%, #e0566a 53%, #ff8a4c 67%, #ffc56b 78%, #ffdca0 100%)',
        sunX: 72,
        sunCore: '#fff3cf',
        sunEdge: '#ffa24f',
        bloom: 'rgba(255, 176, 96, 0.8)',
        halo: 'rgba(255, 140, 80, 0.5)',
        horizonGlow: 'rgba(255, 130, 85, 0.65)',
        rays: 'rgba(255, 210, 160, 0.07)',
        cloudLit: 'rgba(255, 168, 118, 0.95)',
        cloudShade: 'rgba(116, 42, 98, 0.55)',
        hills: [
            ['#c4708a', '#a95a7c'],
            ['#843b6c', '#62285a'],
            ['#2e153a', '#1a0b24'],
        ],
        bird: '#1f0d2a',
        star: { x: 86, y: 11 },
    },
}

// Mây dải mỏng nằm ngang. nearSun: dải mảnh vắt ngang qua mặt trời
const CLOUD_BANDS = [
    { top: '19%', left: '-8%', width: '60vw', height: '5vh', opacity: 0.7, dur: '120s' },
    { top: '30%', left: '42%', width: '68vw', height: '6vh', opacity: 0.65, dur: '150s' },
    { top: '43%', left: '4%', width: '48vw', height: '4vh', opacity: 0.6, dur: '135s' },
    { top: '54%', left: '50%', width: '40vw', height: '3.4vh', opacity: 0.55, dur: '165s' },
    { top: '64%', left: '-4%', width: '52vw', height: '2.6vh', opacity: 0.5, dur: '180s' },
    { top: '73%', nearSun: true, width: '26vw', height: '1.6vh', opacity: 0.8, dur: '90s' },
]

const BIRDS = [
    { top: '0%', delay: '0s', dur: '58s', scale: 1 },
    { top: '9%', delay: '-6s', dur: '64s', scale: 0.8 },
    { top: '4%', delay: '-11s', dur: '61s', scale: 0.65 },
]

const CSS = `
.gh-sun { position: absolute; top: 79%; width: clamp(64px, 9vmin, 120px); aspect-ratio: 1; transform: translate(-50%, -55%); }
.gh-sun--rise { animation: ghRise 120s ease-in-out infinite alternate; }
.gh-sun--set { animation: ghSet 120s ease-in-out infinite alternate; }
.gh-sun__halo { position: absolute; inset: -300%; border-radius: 50%; animation: ghBreathe 9s ease-in-out infinite; }
.gh-sun__disk { position: absolute; inset: 0; border-radius: 50%; filter: blur(.6px); }
.gh-rays { position: absolute; top: 79%; width: 230vmax; height: 230vmax; border-radius: 50%; transform: translate(-50%, -50%);
  -webkit-mask-image: radial-gradient(circle, transparent 2%, #000 4%, rgba(0,0,0,.45) 16%, transparent 34%);
  mask-image: radial-gradient(circle, transparent 2%, #000 4%, rgba(0,0,0,.45) 16%, transparent 34%);
  filter: blur(6px); animation: ghRays 70s ease-in-out infinite alternate; }
.gh-horizon { position: absolute; left: -10%; right: -10%; top: 55%; height: 42%; filter: blur(24px); }
.gh-band { position: absolute; border-radius: 50%; filter: blur(6px); animation: ghDrift var(--dur) ease-in-out infinite alternate; }
.gh-mist { position: absolute; left: -10%; right: -10%; bottom: 12vh; height: 15vh; filter: blur(14px);
  background: linear-gradient(to bottom, transparent, rgba(255, 238, 244, 0.45) 50%, transparent);
  animation: ghMist 45s ease-in-out infinite alternate; }
.gh-hills { position: absolute; left: 0; bottom: 0; width: 100%; height: 28vh; }
.gh-star { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: #fff;
  box-shadow: 0 0 6px 2px rgba(255,255,255,.8), 0 0 22px 7px rgba(255,240,220,.3);
  animation: ghTwinkle 6s ease-in-out infinite; }
.gh-bird { position: absolute; left: 0; animation: ghFly var(--dur) linear infinite; animation-delay: var(--delay); }
.gh-bird svg { display: block; transform-origin: 50% 70%; animation: ghFlap .95s ease-in-out infinite; }
@keyframes ghRise { from { transform: translate(-50%, -40%); } to { transform: translate(-50%, -72%); } }
@keyframes ghSet { from { transform: translate(-50%, -72%); } to { transform: translate(-50%, -40%); } }
@keyframes ghBreathe { 0%, 100% { opacity: .8; transform: scale(1); } 50% { opacity: 1; transform: scale(1.06); } }
@keyframes ghRays { from { transform: translate(-50%, -50%) rotate(-4deg); } to { transform: translate(-50%, -50%) rotate(4deg); } }
@keyframes ghDrift { from { transform: translateX(-3vw); } to { transform: translateX(4vw); } }
@keyframes ghMist { from { transform: translateX(-4vw); opacity: .75; } to { transform: translateX(4vw); opacity: 1; } }
@keyframes ghTwinkle { 0%, 100% { opacity: .65; } 50% { opacity: 1; } }
@keyframes ghFly { 0% { transform: translate(-8vw, 0); } 50% { transform: translate(50vw, -2.5vh); } 100% { transform: translate(108vw, 1vh); } }
@keyframes ghFlap { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(.3); } }
@media (prefers-reduced-motion: reduce) { .golden-hour * { animation: none !important; } }
`

// Ba lớp đồi: xa nhất (mờ, gần màu trời) → gần (đậm)
const HILL_PATHS = [
    'M0,118 C160,96 300,84 470,96 C640,108 760,70 930,66 C1100,62 1240,92 1440,80 L1440,320 L0,320 Z',
    'M0,150 C120,110 240,92 360,108 C480,124 560,84 690,70 C820,56 930,96 1050,104 C1170,112 1290,74 1440,88 L1440,320 L0,320 Z',
    'M0,214 C140,180 260,170 400,190 C540,210 640,168 780,160 C920,152 1020,196 1160,200 C1280,204 1360,176 1440,182 L1440,320 L0,320 Z',
]
const HILL_OPACITY = [0.55, 0.92, 1]

export default function GoldenHourSky({ phase = 'sunset' }) {
    const s = SCENES[phase] ?? SCENES.sunset
    const isSunrise = phase === 'sunrise'
    const birds = isSunrise ? BIRDS.slice(0, 2) : BIRDS

    return (
        <div className="golden-hour absolute inset-0 overflow-hidden" aria-hidden="true">
            <style>{CSS}</style>

            {/* 1. Dải màu khí quyển */}
            <div className="absolute inset-0" style={{ background: s.sky }} />

            {/* 2. Sao Mai (bình minh) / Sao Hôm (hoàng hôn) */}
            <span className="gh-star" style={{ left: `${s.star.x}%`, top: `${s.star.y}%` }} />

            {/* 3. Tia nắng mảnh, thưa, tan dần */}
            <div
                className="gh-rays"
                style={{
                    left: `${s.sunX}%`,
                    background: `repeating-conic-gradient(from 0deg, ${s.rays} 0deg 1.6deg, transparent 1.6deg 7deg, ${s.rays} 7deg 8.2deg, transparent 8.2deg 16deg)`,
                }}
            />

            {/* 4. Quầng sáng chân trời */}
            <div className="gh-horizon" style={{ background: `radial-gradient(ellipse at ${s.sunX}% 55%, ${s.horizonGlow} 0%, transparent 62%)` }} />

            {/* 5. Mặt trời chạm đồi */}
            <div className={`gh-sun ${isSunrise ? 'gh-sun--rise' : 'gh-sun--set'}`} style={{ left: `${s.sunX}%` }}>
                <span className="gh-sun__halo" style={{ background: `radial-gradient(circle, ${s.halo} 0%, transparent 60%)` }} />
                <span
                    className="gh-sun__disk"
                    style={{
                        background: `radial-gradient(circle at 50% 45%, ${s.sunCore} 0%, ${s.sunCore} 48%, ${s.sunEdge} 100%)`,
                        boxShadow: `0 0 26px 8px ${s.bloom}, 0 0 90px 36px ${s.halo}`,
                    }}
                />
            </div>

            {/* 6. Mây dải mỏng: mặt trên tím sẫm, mặt dưới bắt nắng */}
            {CLOUD_BANDS.map((b, i) => (
                <div
                    key={i}
                    className="gh-band"
                    style={{
                        top: b.top,
                        left: b.nearSun ? `${s.sunX - 13}%` : b.left,
                        width: b.width,
                        height: b.height,
                        opacity: b.opacity,
                        '--dur': b.dur,
                        background: `radial-gradient(ellipse 50% 60% at 50% 72%, ${s.cloudLit}, transparent 72%), radial-gradient(ellipse 55% 70% at 50% 35%, ${s.cloudShade}, transparent 72%)`,
                    }}
                />
            ))}

            {/* 7. Sương sớm trên đồi (bình minh) */}
            {isSunrise && <div className="gh-mist" />}

            {/* 8. Ba lớp đồi mờ dần theo khoảng cách */}
            <svg className="gh-hills" viewBox="0 0 1440 320" preserveAspectRatio="none">
                <defs>
                    {s.hills.map(([top, bottom], i) => (
                        <linearGradient key={i} id={`gh-hill-${phase}-${i}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={top} />
                            <stop offset="100%" stopColor={bottom} />
                        </linearGradient>
                    ))}
                </defs>
                {HILL_PATHS.map((d, i) => (
                    <path key={i} d={d} fill={`url(#gh-hill-${phase}-${i})`} opacity={HILL_OPACITY[i]} />
                ))}
            </svg>

            {/* 9. Chim bay (hoàng hôn: chim về tổ) */}
            <div className="absolute inset-x-0" style={{ top: isSunrise ? '30%' : '33%' }}>
                {birds.map((b, i) => (
                    <div key={i} className="gh-bird" style={{ top: b.top, '--dur': b.dur, '--delay': b.delay }}>
                        <svg width={22 * b.scale} height={10 * b.scale} viewBox="0 0 22 10">
                            <path d="M1 7 Q6 1 11 7 Q16 1 21 7" fill="none" stroke={s.bird} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                ))}
            </div>
        </div>
    )
}