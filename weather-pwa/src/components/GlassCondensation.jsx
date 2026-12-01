// src/components/GlassCondensation.jsx
// Nước đọng trên kính. Tối ưu: phần đứng yên (dải nước loang, hạt sương, giọt tĩnh,
// giọt con văng ra) được vẽ MỘT LẦN vào canvas ẩn; mỗi khung chỉ dán lại ảnh đó
// và vẽ vài giọt đang trượt → nhẹ hơn rất nhiều so với vẽ lại hàng trăm giọt mỗi khung.
import { useEffect, useRef } from 'react'

export default function GlassCondensation({ isDark = true }) {
    const canvasRef = useRef(null)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')

        // Canvas ẩn chứa lớp nước tĩnh
        const staticCanvas = document.createElement('canvas')
        const sctx = staticCanvas.getContext('2d')

        let animationFrameId
        let width = 0
        let height = 0

        // ── 1. CẤU TRÚC DỮ LIỆU VẬT LÝ ──
        let trails = []
        let staticDrops = []
        let microBeads = []
        let tricklingDrops = []
        let daughterDrops = [] // Các giọt nước nhỏ bị văng lại khi giọt lớn chảy qua

        const handleResize = () => {
            if (!canvas) return
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            width = window.innerWidth
            height = window.innerHeight
            canvas.width = Math.round(width * dpr)
            canvas.height = Math.round(height * dpr)
            canvas.style.width = `${width}px`
            canvas.style.height = `${height}px`
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

            staticCanvas.width = canvas.width
            staticCanvas.height = canvas.height
            sctx.setTransform(dpr, 0, 0, dpr, 0, 0)

            initScene()
            paintStaticLayer()
        }

        window.addEventListener('resize', handleResize)

        function initScene() {
            // A. Dải nước mờ loang (Vertical Rivulets)
            const trailCount = Math.max(5, Math.floor(width / 200))
            trails = []
            for (let i = 0; i < trailCount; i++) {
                const startX = (i + 0.5) * (width / trailCount) + (Math.random() - 0.5) * 50
                const points = []
                let currX = startX
                const segments = 22
                for (let j = 0; j <= segments; j++) {
                    const currY = (j / segments) * height
                    currX += (Math.random() - 0.5) * 12
                    points.push({ x: currX, y: currY })
                }
                trails.push({
                    points,
                    width: 7 + Math.random() * 9,
                    opacity: 0.08 + Math.random() * 0.12
                })
            }

            // B. Hạt nước tĩnh nổi khối 3D quang học (Static Drops)
            const dropCount = Math.max(110, Math.floor((width * height) / 8500))
            staticDrops = []
            for (let i = 0; i < dropCount; i++) {
                staticDrops.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    r: 1.6 + Math.random() * 4.2,
                    elongation: 1.05 + Math.random() * 0.22,
                    slantAngle: (Math.random() - 0.5) * 0.15
                })
            }

            // C. Bụi sương mịn ngưng tụ li ti (Micro-beads Spray)
            const microCount = Math.max(260, Math.floor((width * height) / 3800))
            microBeads = []
            for (let i = 0; i < microCount; i++) {
                microBeads.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    r: 0.5 + Math.random() * 1.1,
                    opacity: 0.25 + Math.random() * 0.45
                })
            }

            // D. Giọt nước chảy động theo vật lý Stick-Slip (Dính - Trượt giật)
            const activeCount = Math.max(5, Math.floor(width / 220))
            tricklingDrops = []
            for (let i = 0; i < activeCount; i++) {
                tricklingDrops.push(createTricklingDrop(i, true))
            }
            daughterDrops = []
        }

        // Tạo một giọt trượt với vật lý sức căng bề mặt
        function createTricklingDrop(index, initialRandom = false) {
            const laneWidth = width / Math.max(5, Math.floor(width / 220))
            const x = (index + 0.5) * laneWidth + (Math.random() - 0.5) * (laneWidth * 0.7)
            const y = initialRandom ? Math.random() * height * 0.7 : -20 - Math.random() * 80

            return {
                x,
                y,
                baseX: x,
                r: 3.5 + Math.random() * 3.2,
                vy: 0,
                state: 'stick', // 'stick' (đang dính) hoặc 'slip' (đang trượt vọt)
                stickTimer: Math.floor(15 + Math.random() * 45), // Số frame bám dính trước khi trượt
                slipDistance: 0,
                trailHistory: [], // Lưu vết đường trượt
                elongation: 1.15
            }
        }

        // ── 2. QUANG HỌC VẼ GIỌT NƯỚC 3D (g = context đích: canvas chính hoặc canvas ẩn) ──
        function drawWaterDroplet(g, x, y, r, elongation = 1.15, angle = 0) {
            g.save()
            g.translate(x, y)
            g.rotate(angle)

            const rx = r
            const ry = r * elongation

            // Tạo hình giọt nước (Nếu đang trượt nhanh -> vuốt nhọn đuôi giọt lệ hữu cơ)
            g.beginPath()
            if (elongation > 1.35) {
                const tailY = -ry * 1.1
                g.moveTo(0, tailY)
                g.bezierCurveTo(rx * 0.85, -ry * 0.25, rx * 1.08, ry * 0.55, 0, ry)
                g.bezierCurveTo(-rx * 1.08, ry * 0.55, -rx * 0.85, -ry * 0.25, 0, tailY)
            } else {
                g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
            }

            // 1. Bóng đổ khúc xạ sườn và đáy tạo khối nổi
            g.save()
            g.shadowColor = isDark ? 'rgba(0, 0, 0, 0.75)' : 'rgba(15, 23, 42, 0.55)'
            g.shadowBlur = Math.max(2, r * 0.65)
            g.shadowOffsetY = Math.max(1, ry * 0.22)
            g.fillStyle = isDark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(30, 41, 59, 0.35)'
            g.fill()
            g.restore()

            // 2. Thân giọt nước thủy tinh thấu kính khúc xạ
            const bodyGrad = g.createRadialGradient(-rx * 0.28, -ry * 0.32, r * 0.08, 0, 0, ry)
            bodyGrad.addColorStop(0, 'rgba(241, 245, 249, 0.85)')
            bodyGrad.addColorStop(0.2, 'rgba(203, 213, 225, 0.45)')
            bodyGrad.addColorStop(0.55, 'rgba(148, 163, 184, 0.35)')
            bodyGrad.addColorStop(0.85, 'rgba(71, 85, 105, 0.65)')
            bodyGrad.addColorStop(1, 'rgba(15, 23, 42, 0.88)')
            g.fillStyle = bodyGrad
            g.fill()

            // 3. Viền tối quang học khúc xạ mặt kính
            g.lineWidth = Math.min(1.2, Math.max(0.65, r * 0.14))
            g.strokeStyle = 'rgba(226, 232, 240, 0.48)'
            g.stroke()

            // 4. Ánh sáng hội tụ ở đáy
            g.beginPath()
            g.ellipse(0, ry * 0.52, rx * 0.68, ry * 0.28, 0, 0, Math.PI)
            g.fillStyle = 'rgba(226, 232, 240, 0.48)'
            g.fill()

            // 5. Đốm sáng đỉnh sắc nét
            g.beginPath()
            const glintRx = rx * 0.26
            const glintRy = Math.min(ry * 0.18, r * 0.25)
            g.ellipse(-rx * 0.3, -ry * 0.36, glintRx, glintRy, -Math.PI / 5, 0, Math.PI * 2)
            g.fillStyle = 'rgba(255, 255, 255, 0.9)'
            g.shadowColor = 'rgba(255, 255, 255, 0.95)'
            g.fill()

            // 6. Đốm phản xạ phụ li ti ở góc đối diện
            if (r > 3) {
                g.beginPath()
                g.arc(rx * 0.28, ry * 0.34, Math.max(0.55, r * 0.09), 0, Math.PI * 2)
                g.fillStyle = 'rgba(226, 232, 240, 0.5)'
                g.fill()
            }

            g.restore()
        }

        // Vẽ lớp nước tĩnh vào canvas ẩn — chỉ chạy khi khởi tạo / đổi kích thước màn hình
        function paintStaticLayer() {
            sctx.clearRect(0, 0, width, height)

            // A. Dải nước chảy mờ nền (Rivulets) — blur chỉ tốn 1 lần
            sctx.save()
            sctx.filter = 'blur(4.5px)'
            sctx.lineCap = 'round'
            sctx.lineJoin = 'round'
            trails.forEach(trail => {
                sctx.beginPath()
                sctx.moveTo(trail.points[0].x, trail.points[0].y)
                for (let i = 1; i < trail.points.length; i++) {
                    sctx.lineTo(trail.points[i].x, trail.points[i].y)
                }
                sctx.lineWidth = trail.width
                sctx.strokeStyle = `rgba(148, 163, 184, ${trail.opacity * 0.55})`
                sctx.stroke()
            })
            sctx.restore()

            // B. Bụi sương mịn ngưng tụ li ti
            microBeads.forEach(bead => {
                sctx.beginPath()
                sctx.arc(bead.x, bead.y, bead.r, 0, Math.PI * 2)
                sctx.fillStyle = `rgba(203, 213, 225, ${bead.opacity * 0.75})`
                sctx.fill()
            })

            // C. Giọt nước 3D đọng tĩnh
            staticDrops.forEach(drop => {
                drawWaterDroplet(sctx, drop.x, drop.y, drop.r, drop.elongation, drop.slantAngle)
            })
        }

        handleResize()

        // ── 3. VÒNG LẶP: dán lớp tĩnh + vẽ các giọt đang trượt ──
        function render() {
            ctx.clearRect(0, 0, width, height)
            ctx.drawImage(staticCanvas, 0, 0, width, height)

            tricklingDrops.forEach((td, idx) => {
                if (td.state === 'stick') {
                    // DÍNH: giọt nước bám yên dưới sức căng bề mặt
                    td.elongation = 1.18
                    td.stickTimer--
                    if (td.stickTimer <= 0) {
                        // Phá vỡ sức căng bề mặt -> TRƯỢT VỌT
                        td.state = 'slip'
                        td.slipDistance = 50 + Math.random() * 110
                        td.vy = 2.4 + Math.random() * 3.2
                    }
                } else if (td.state === 'slip') {
                    // TRƯỢT: giọt nước dãn dài và lao xuống nhanh
                    td.y += td.vy
                    td.x = td.baseX + Math.sin(td.y * 0.04) * 5
                    td.slipDistance -= td.vy
                    td.elongation = Math.min(2.1, 1.3 + td.vy * 0.18)

                    // Lưu vết nước ẩm kéo theo sau giọt nước
                    td.trailHistory.push({ x: td.x, y: td.y })
                    if (td.trailHistory.length > 18) td.trailHistory.shift()

                    // Thỉnh thoảng văng lại một hạt nước con → vẽ thẳng vào lớp tĩnh (chỉ 1 lần)
                    if (Math.random() < 0.04 && daughterDrops.length < 35) {
                        const d = {
                            x: td.x + (Math.random() - 0.5) * 2,
                            y: td.y - td.r * 1.5,
                            r: 1.2 + Math.random() * 1.2
                        }
                        daughterDrops.push(d)
                        drawWaterDroplet(sctx, d.x, d.y, d.r, 1.1, 0)
                    }

                    // Hết đoạn trượt -> ma sát giữ lại, quay về trạng thái DÍNH
                    if (td.slipDistance <= 0) {
                        td.state = 'stick'
                        td.stickTimer = Math.floor(18 + Math.random() * 40)
                        td.vy = 0
                    }
                }

                // Vệt nước ẩm sau đuôi giọt: 2 nét chồng nhau tạo viền mềm (thay cho filter blur)
                if (td.trailHistory.length > 2) {
                    ctx.beginPath()
                    ctx.moveTo(td.trailHistory[0].x, td.trailHistory[0].y)
                    for (let i = 1; i < td.trailHistory.length; i++) {
                        ctx.lineTo(td.trailHistory[i].x, td.trailHistory[i].y)
                    }
                    const wakeWidth = Math.max(1.8, td.r * 0.6)
                    ctx.lineCap = 'round'
                    ctx.lineJoin = 'round'
                    ctx.lineWidth = wakeWidth + 4
                    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)'
                    ctx.stroke()
                    ctx.lineWidth = wakeWidth
                    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)'
                    ctx.stroke()
                }

                // Giọt nước đang trượt
                drawWaterDroplet(ctx, td.x, td.y, td.r, td.elongation, 0)

                // Rơi khỏi đáy màn hình -> tái sinh ở đỉnh
                if (td.y > height + 40) {
                    tricklingDrops[idx] = createTricklingDrop(idx, false)
                }
            })

            animationFrameId = requestAnimationFrame(render)
        }

        render()

        return () => {
            window.removeEventListener('resize', handleResize)
            cancelAnimationFrame(animationFrameId)
        }
    }, [isDark])

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-[1] w-full h-full opacity-80"
        />
    )
}