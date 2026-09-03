import { useEffect, useRef } from 'react'

export function Live3DCanvas({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    let width = 0
    let height = 0

    // Mouse tracking for dynamic 3D perspective
    let targetRotX = 0
    let targetRotY = 0
    let currentRotX = 0
    let currentRotY = 0

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left) / (rect.width || 1) - 0.5
      const y = (e.clientY - rect.top) / (rect.height || 1) - 0.5
      targetRotY = x * 1.5
      targetRotX = -y * 1.5
    }

    window.addEventListener('mousemove', handleMouseMove)

    // Resize handler
    const handleResize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = parent.clientWidth
      height = parent.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    handleResize()
    const resizeObserver = new ResizeObserver(handleResize)
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement)
    }

    // Mathematical definition of 3D Icosahedron
    const phi = (1 + Math.sqrt(5)) / 2
    const baseVertices = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ].map(([x, y, z]) => {
      const len = Math.hypot(x, y, z)
      return [x / len, y / len, z / len] as [number, number, number]
    })

    // Icosahedron 30 edges
    const edges: Array<[number, number]> = [
      [0, 1], [0, 5], [0, 7], [0, 10], [0, 11],
      [1, 5], [1, 7], [1, 8], [1, 9],
      [2, 3], [2, 4], [2, 6], [2, 10], [2, 11],
      [3, 4], [3, 6], [3, 8], [3, 9],
      [4, 5], [4, 9], [4, 11],
      [5, 9], [5, 11],
      [6, 7], [6, 8], [6, 10],
      [7, 8], [7, 10],
      [8, 9],
      [10, 11]
    ]

    // Inner rotating octahedron
    const innerVertices: Array<[number, number, number]> = [
      [1, 0, 0], [-1, 0, 0],
      [0, 1, 0], [0, -1, 0],
      [0, 0, 1], [0, 0, -1]
    ]
    const innerEdges: Array<[number, number]> = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [2, 5], [3, 4], [3, 5]
    ]

    // Floating 3D ambient particles
    const particleCount = 75
    const particles = Array.from({ length: particleCount }, () => {
      const u = Math.random()
      const v = Math.random()
      const theta = u * 2.0 * Math.PI
      const phiAngle = Math.acos(2.0 * v - 1.0)
      const r = Math.cbrt(Math.random()) * 220 + 70
      return {
        x: r * Math.sin(phiAngle) * Math.cos(theta),
        y: r * Math.sin(phiAngle) * Math.sin(theta),
        z: r * Math.cos(phiAngle),
        size: Math.random() * 2 + 1,
        color: Math.random() > 0.4 ? '#818cf8' : Math.random() > 0.5 ? '#c084fc' : '#38bdf8',
        speed: (Math.random() * 0.005 + 0.002) * (Math.random() > 0.5 ? 1 : -1)
      }
    })

    let angle = 0

    // Render loop
    const render = () => {
      if (!ctx || width === 0 || height === 0) return

      ctx.clearRect(0, 0, width, height)

      // Smooth inertia towards mouse
      currentRotX += (targetRotX - currentRotX) * 0.06
      currentRotY += (targetRotY - currentRotY) * 0.06

      angle += 0.008
      const rotX = currentRotX + Math.sin(angle * 0.6) * 0.2
      const rotY = currentRotY + angle

      const cx = width / 2
      const cy = height / 2 + 15
      const focalLength = 380
      const baseRadius = Math.min(width, height) * 0.38

      // Helper 3D rotation + projection
      const project = (x: number, y: number, z: number, rx: number, ry: number) => {
        // Rotate around Y
        const cosY = Math.cos(ry)
        const sinY = Math.sin(ry)
        const x1 = x * cosY - z * sinY
        const z1 = x * sinY + z * cosY

        // Rotate around X
        const cosX = Math.cos(rx)
        const sinX = Math.sin(rx)
        const y2 = y * cosX - z1 * sinX
        const z2 = y * sinX + z1 * cosX

        // Perspective scale
        const scale = focalLength / (focalLength + z2 + 280)
        return {
          px: cx + x1 * scale,
          py: cy + y2 * scale,
          z: z2,
          scale,
          alpha: Math.max(0.15, Math.min(1, (z2 + 250) / 450))
        }
      }

      // 1. Draw ambient floating galaxy particles
      particles.forEach((p) => {
        // Self orbit
        const cosS = Math.cos(p.speed)
        const sinS = Math.sin(p.speed)
        const px1 = p.x * cosS - p.z * sinS
        const pz1 = p.x * sinS + p.z * cosS
        p.x = px1
        p.z = pz1

        const projected = project(p.x, p.y, p.z, rotX * 0.5, rotY * 0.4)
        ctx.beginPath()
        ctx.arc(projected.px, projected.py, p.size * projected.scale, 0, Math.PI * 2)
        ctx.fillStyle = p.color
        ctx.globalAlpha = projected.alpha * 0.7
        ctx.fill()
      })

      // 2. Project Outer 3D Icosahedron
      const projectedOuter = baseVertices.map(([vx, vy, vz]) =>
        project(vx * baseRadius, vy * baseRadius, vz * baseRadius, rotX, rotY)
      )

      // Draw outer glowing edges
      ctx.lineWidth = 1.4
      edges.forEach(([i, j]) => {
        const p1 = projectedOuter[i]
        const p2 = projectedOuter[j]
        const avgZ = (p1.z + p2.z) / 2
        const edgeAlpha = Math.max(0.12, Math.min(0.95, (avgZ + 200) / 380))

        const grad = ctx.createLinearGradient(p1.px, p1.py, p2.px, p2.py)
        grad.addColorStop(0, '#6366f1')
        grad.addColorStop(0.5, '#a855f7')
        grad.addColorStop(1, '#38bdf8')

        ctx.beginPath()
        ctx.moveTo(p1.px, p1.py)
        ctx.lineTo(p2.px, p2.py)
        ctx.strokeStyle = grad
        ctx.globalAlpha = edgeAlpha
        ctx.stroke()
      })

      // Draw outer glowing vertices
      projectedOuter.forEach((p) => {
        const nodeRadius = 3.5 * p.scale
        ctx.beginPath()
        ctx.arc(p.px, p.py, nodeRadius, 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff'
        ctx.globalAlpha = p.alpha
        ctx.shadowBlur = 10
        ctx.shadowColor = '#818cf8'
        ctx.fill()
        ctx.shadowBlur = 0
      })

      // 3. Project & Draw Inner Counter-Rotating Core
      const innerRadius = baseRadius * 0.48
      const innerRotX = -rotX * 1.3
      const innerRotY = -rotY * 1.5
      const projectedInner = innerVertices.map(([vx, vy, vz]) =>
        project(vx * innerRadius, vy * innerRadius, vz * innerRadius, innerRotX, innerRotY)
      )

      ctx.lineWidth = 1.2
      innerEdges.forEach(([i, j]) => {
        const p1 = projectedInner[i]
        const p2 = projectedInner[j]
        ctx.beginPath()
        ctx.moveTo(p1.px, p1.py)
        ctx.lineTo(p2.px, p2.py)
        ctx.strokeStyle = '#22d3ee'
        ctx.globalAlpha = Math.max(0.2, (p1.alpha + p2.alpha) / 2)
        ctx.stroke()
      })

      projectedInner.forEach((p) => {
        ctx.beginPath()
        ctx.arc(p.px, p.py, 3 * p.scale, 0, Math.PI * 2)
        ctx.fillStyle = '#38bdf8'
        ctx.globalAlpha = p.alpha
        ctx.shadowBlur = 12
        ctx.shadowColor = '#22d3ee'
        ctx.fill()
        ctx.shadowBlur = 0
      })

      // Center energy pulse orb
      const pulse = Math.sin(angle * 3) * 0.15 + 1
      const coreProjected = project(0, 0, 0, rotX, rotY)
      const radGrad = ctx.createRadialGradient(
        coreProjected.px, coreProjected.py, 0,
        coreProjected.px, coreProjected.py, 45 * pulse * coreProjected.scale
      )
      radGrad.addColorStop(0, 'rgba(168, 85, 247, 0.45)')
      radGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.25)')
      radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')

      ctx.beginPath()
      ctx.arc(coreProjected.px, coreProjected.py, 45 * pulse * coreProjected.scale, 0, Math.PI * 2)
      ctx.fillStyle = radGrad
      ctx.globalAlpha = 1
      ctx.fill()

      animationFrameId = requestAnimationFrame(render)
    }

    animationFrameId = requestAnimationFrame(render)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationFrameId)
      resizeObserver.disconnect()
    }
  }, [])

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full pointer-events-none"
      />
    </div>
  )
}
