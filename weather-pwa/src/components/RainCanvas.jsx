// src/components/RainCanvas.jsx
// Mưa vẽ bằng canvas: 3 tầng chiều sâu, vệt mờ chuyển động đúng hướng gió,
// gió giật, nước bắn khi chạm đất và chớp dông rọi sáng màn mưa.
import { useEffect, useRef } from 'react'

// Tầng xa → gần. speed: px/giây (chuẩn cho màn cao 900px); ground: vị trí chạm đất (tỉ lệ chiều cao)
const LAYERS = [
    { share: 0.5, speed: [620, 820], width: 0.7, alpha: 0.24, ground: [0.68, 0.86], splash: 0.08 },
    { share: 0.32, speed: [980, 1250], width: 1.0, alpha: 0.34, ground: [0.82, 0.96], splash: 0.35 },
    { share: 0.18, speed: [1450, 1850], width: 1.4, alpha: 0.46, ground: [0.94, 1.04], splash: 0.7 },
]
const EXPOSURE = 0.034       // "thời gian phơi sáng": độ dài vệt = tốc độ × EXPOSURE
const DENSITY = 700          // số hạt trên 1 triệu px² khi mưa to nhất
const MAX_DROPS = 1400
const FALL_SPEED_KMH = 32    // tốc độ rơi thật của hạt mưa (~9 m/s) → góc nghiêng = atan(gió / 32)
const MAX_SPLASH_PARTS = 320

const rand = (a, b) => a + Math.random() * (b - a)

export default function RainCanvas({ intensity = 0.5, windSpeed = 10, storm = false, night = false }) {
    const canvasRef = useRef(null)
    const paramsRef = useRef({ intensity, windSpeed, storm, night })

    // Cập nhật thông số mà không khởi động lại animation
    useEffect(() => {
        paramsRef.current = { intensity, windSpeed, storm, night }
    }, [intensity, windSpeed, storm, night])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

        let w = 0
        let h = 0
        let scale = 1
        let rafId = 0
        let last = performance.now()
        let t = 0
        const drops = LAYERS.map(() => [])
        const ripples = []
        const sprays = []
        let nextStrike = rand(3, 7)
        let strikeAt = -10
        let strikeX = 0.5

        const respawn = (p, layer, tan, fromTop) => {
            p.speed = rand(layer.speed[0], layer.speed[1]) * scale
            p.groundY = rand(layer.ground[0], layer.ground[1]) * h
            p.y = fromTop ? rand(-0.3 * h, -20) : rand(-0.2 * h, p.groundY)
            // trải rộng sang trái đủ để gió đẩy hạt vào khung hình
            p.x = rand(-tan * h, w)
            return p
        }

        const targetCount = (intensityNow) =>
            Math.min(MAX_DROPS, Math.round(DENSITY * (w * h / 1e6) * (0.18 + 0.82 * intensityNow)))

        const windAngle = (windKmh) => {
            const base = Math.atan(Math.min(windKmh, 45) / FALL_SPEED_KMH)
            // gió giật: tổng vài sóng sin lệch pha → lắc tự nhiên, không lặp đều
            const gust = Math.sin(t * 0.35) * 0.6 + Math.sin(t * 0.83 + 1.7) * 0.3 + Math.sin(t * 2.1 + 0.4) * 0.1
            return Math.min(0.75, Math.max(0.03, base * (1 + 0.28 * gust) + 0.02 * gust))
        }

        const lightningLevel = () => {
            if (t >= nextStrike) {
                strikeAt = t
                strikeX = rand(0.15, 0.85)
                nextStrike = t + rand(5, 14)
            }
            const s = t - strikeAt
            if (s > 1.4) return 0
            const pulse = (start, peak, decay) => (s < start ? 0 : peak * Math.exp(-(s - start) / decay))
            return Math.min(1, Math.max(pulse(0, 1, 0.07), pulse(0.13, 0.55, 0.05), pulse(0.27, 0.85, 0.16)))
        }

        const addSplash = (x, y, layerIndex, sin) => {
            if (ripples.length + sprays.length > MAX_SPLASH_PARTS) return
            const size = layerIndex === 2 ? 1 : layerIndex === 1 ? 0.65 : 0.4
            ripples.push({ x, y, r: 0.5, max: rand(5, 11) * size * scale, life: 0, dur: rand(0.35, 0.6) })
            if (layerIndex === 0) return
            const count = layerIndex === 2 ? 2 + Math.floor(Math.random() * 2) : 1
            for (let i = 0; i < count; i++) {
                sprays.push({
                    x, y,
                    vx: (rand(-70, 70) + sin * 60) * size * scale,
                    vy: -rand(90, 180) * size * scale,
                    life: 0,
                    dur: rand(0.22, 0.38),
                })
            }
        }

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            w = window.innerWidth
            h = window.innerHeight
            scale = h / 900
            canvas.width = Math.round(w * dpr)
            canvas.height = Math.round(h * dpr)
            canvas.style.width = `${w}px`
            canvas.style.height = `${h}px`
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

            // Rải sẵn hạt trên toàn màn hình để không có khoảng trống lúc mới mở
            const total = targetCount(paramsRef.current.intensity)
            const tan = Math.tan(windAngle(paramsRef.current.windSpeed))
            LAYERS.forEach((layer, i) => {
                drops[i].length = 0
                const n = Math.round(total * layer.share)
                for (let k = 0; k < n; k++) drops[i].push(respawn({}, layer, tan, false))
            })
        }

        const frame = (dt) => {
            const { intensity: inten, windSpeed: wind, storm: isStorm, night: isNight } = paramsRef.current
            const angle = windAngle(wind)
            const sin = Math.sin(angle)
            const cos = Math.cos(angle)
            const tan = sin / cos
            const rgb = isNight ? '176,196,226' : '214,226,242'
            const gravity = 900 * scale

            ctx.clearRect(0, 0, w, h)

            // Chớp dông: vẽ trước để màn mưa nổi lên trên nền sáng
            const flash = isStorm && !reduceMotion ? lightningLevel() : 0
            if (flash > 0.01) {
                const g = ctx.createRadialGradient(strikeX * w, -h * 0.1, 0, strikeX * w, -h * 0.1, h * 1.3)
                g.addColorStop(0, `rgba(225,230,255,${0.55 * flash})`)
                g.addColorStop(0.5, `rgba(190,200,255,${0.18 * flash})`)
                g.addColorStop(1, 'rgba(190,200,255,0)')
                ctx.fillStyle = g
                ctx.fillRect(0, 0, w, h)
                // chớp thật làm sáng cả bầu trời trong tích tắc
                ctx.fillStyle = `rgba(200,210,255,${0.1 * flash})`
                ctx.fillRect(0, 0, w, h)
            }

            // Tăng/giảm số hạt dần theo cường độ mưa
            const total = targetCount(inten)
            ctx.lineCap = 'round'

            LAYERS.forEach((layer, li) => {
                const arr = drops[li]
                const target = Math.round(total * layer.share)
                for (let k = 0; k < 12 && arr.length < target; k++) arr.push(respawn({}, layer, tan, true))
                if (arr.length > target) arr.length = Math.max(target, arr.length - 12)

                // Cập nhật vị trí
                for (const p of arr) {
                    p.x += p.speed * sin * dt
                    p.y += p.speed * cos * dt
                    if (p.y >= p.groundY) {
                        if (Math.random() < layer.splash * (0.4 + 0.6 * inten)) addSplash(p.x, p.groundY, li, sin)
                        respawn(p, layer, tan, true)
                    } else if (p.x > w + 40) {
                        respawn(p, layer, tan, true)
                    }
                }

                const alpha = Math.min(1, layer.alpha * (0.75 + 0.35 * inten) * (1 + 2.2 * flash))
                ctx.lineWidth = layer.width

                // Đuôi vệt (mờ) → đầu vệt (rõ): mô phỏng motion blur
                ctx.strokeStyle = `rgba(${rgb},${alpha * 0.35})`
                ctx.beginPath()
                for (const p of arr) {
                    const len = p.speed * EXPOSURE
                    ctx.moveTo(p.x - sin * len, p.y - cos * len)
                    ctx.lineTo(p.x - sin * len * 0.45, p.y - cos * len * 0.45)
                }
                ctx.stroke()

                ctx.strokeStyle = `rgba(${rgb},${alpha})`
                ctx.beginPath()
                for (const p of arr) {
                    const len = p.speed * EXPOSURE
                    ctx.moveTo(p.x - sin * len * 0.45, p.y - cos * len * 0.45)
                    ctx.lineTo(p.x, p.y)
                }
                ctx.stroke()
            })

            // Vòng gợn nước trên mặt đất (hình elip vì nhìn nghiêng)
            ctx.lineWidth = 1
            for (let i = ripples.length - 1; i >= 0; i--) {
                const r = ripples[i]
                r.life += dt
                const k = r.life / r.dur
                if (k >= 1) { ripples.splice(i, 1); continue }
                const radius = r.max * (1 - (1 - k) * (1 - k))
                ctx.strokeStyle = `rgba(${rgb},${0.38 * (1 - k)})`
                ctx.beginPath()
                ctx.ellipse(r.x, r.y, radius, radius * 0.28, 0, 0, Math.PI * 2)
                ctx.stroke()
            }

            // Tia nước bắn lên rồi rơi xuống theo trọng lực
            ctx.strokeStyle = `rgba(${rgb},0.5)`
            ctx.beginPath()
            for (let i = sprays.length - 1; i >= 0; i--) {
                const s = sprays[i]
                s.life += dt
                if (s.life >= s.dur) { sprays.splice(i, 1); continue }
                s.vy += gravity * dt
                s.x += s.vx * dt
                s.y += s.vy * dt
                ctx.moveTo(s.x - s.vx * 0.012, s.y - s.vy * 0.012)
                ctx.lineTo(s.x, s.y)
            }
            ctx.stroke()
        }

        const loop = () => {
            const now = performance.now()
            const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
            last = now
            t += dt
            frame(dt)
            rafId = requestAnimationFrame(loop)
        }

        resize()
        window.addEventListener('resize', resize)
        if (reduceMotion) {
            frame(0) // chỉ vẽ một khung tĩnh
        } else {
            rafId = requestAnimationFrame(loop)
        }

        return () => {
            cancelAnimationFrame(rafId)
            window.removeEventListener('resize', resize)
        }
    }, [])

    return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" aria-hidden="true" />
}