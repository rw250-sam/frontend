import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { createDealPeople, SHOW } from './dealPeople'

const LOOP = 20
const ease = (x) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c) }

// Building times (seconds) where it is complete and waits for the two people
const HOLDS = [3.5, 14.5]

// Returns [building time, time since the people entered or -1]
function timeline(t) {
  let c = t % (LOOP + HOLDS.length * SHOW)
  for (const at of HOLDS) {
    if (c < at) break
    if (c < at + SHOW) return [at, c - at]
    c -= SHOW
  }
  return [c, -1]
}

export function createFormScene(box) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) // throws without WebGL
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.8
  renderer.shadowMap.enabled = true
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  box.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = pmrem.fromScene(room, 0.04)
  scene.environment = env.texture
  scene.environmentIntensity = 0.45

  const sun = new THREE.DirectionalLight(0xffffff, 1.3)
  sun.position.set(5, 8, 4)
  sun.castShadow = true
  const sweep = new THREE.PointLight(0xffffff, 3.5, 12)
  const model = new THREE.Group()
  scene.add(sun, sweep, model)

  const concrete = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 })
  const charcoal = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.25 })
  const metal = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.3, metalness: 0.65 })
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9ca3af, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.4, depthWrite: false })
  const edge = new THREE.LineBasicMaterial({ color: 0xd1d5db, transparent: true })
  const plan = new THREE.LineBasicMaterial({ color: 0xd1d5db, transparent: true })

  // [width, height, depth, x, y, z, material]; y is the bottom of the piece
  const spec = [
    [4.4, 0.18, 3, 0, 0, 0, concrete],
    [0.18, 1.5, 2.2, -1.7, 0.18, -0.2, charcoal],
    [2.2, 1.3, 1.7, -0.4, 0.18, -0.3, glass],
    [0.1, 1.5, 0.1, 1.1, 0.18, 0.9, metal],
    [0.1, 1.5, 0.1, 1.9, 0.18, 0.9, metal],
    [0.1, 1.5, 0.1, 1.9, 0.18, -0.9, metal],
    [3.9, 0.18, 2.5, 0.1, 1.68, 0, concrete],
    [2.4, 1.1, 1.8, 0.5, 1.86, -0.2, glass],
    [0.18, 1.1, 2, 1.75, 1.86, -0.2, concrete],
    [3.1, 0.16, 2.3, 0.4, 2.96, -0.2, charcoal],
    [1.2, 0.7, 1.2, -0.3, 3.12, -0.4, concrete],
  ]
  const parts = spec.map(([w, h, d, x, y, z, mat], i) => {
    const geo = new THREE.BoxGeometry(w, h, d)
    const edges = new THREE.EdgesGeometry(geo)
    const mesh = new THREE.Mesh(geo, mat)
    mesh.castShadow = mat !== glass
    mesh.receiveShadow = true
    mesh.add(new THREE.LineSegments(edges, edge))
    const ghost = new THREE.LineSegments(edges, plan) // blueprint outline
    const home = new THREE.Vector3(x, y + h / 2 - 1.8, z)
    ghost.position.copy(home)
    const from = new THREE.Vector3((i % 3 - 1) * 2.5, (i % 2 ? 2.5 : -1.5), -3)
    model.add(mesh, ghost)
    return { mesh, home, from, delay: 0.2 + i * 0.12 }
  })
  const grid = new THREE.GridHelper(7, 14, 0x999999, 0x666666)
  grid.position.y = -1.82
  grid.material.transparent = true
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.3 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -1.81
  floor.receiveShadow = true
  model.add(grid, floor)

  const people = createDealPeople(scene)

  const mouse = new THREE.Vector2()
  const look = new THREE.Vector2()
  let hover = 0, distance = 12, frame = 0, visible = true, playing = false, time = HOLDS[0], last = 0

  function draw(t) {
    const [cycle, meeting] = timeline(t)
    people.update(meeting)
    const lines = ease(t / 1.2)
    plan.opacity = lines * 0.2
    grid.material.opacity = 0.15 + lines * 0.25
    let built = 0
    parts.forEach(({ mesh, home, from, delay }) => {
      let p
      if (cycle < 6) {
        p = ease((cycle - delay) / 1.8)
      } else if (cycle < 11) {
        p = 1 - ease((cycle - 6 - delay * 0.1) / 1.8)
      } else if (cycle < 17) {
        p = ease((cycle - 11 - (1.4 - delay) * 0.1) / 1.8)
      } else {
        p = 1 - ease((cycle - 17 - delay * 0.1) / 1.8)
      }
      mesh.position.copy(home).addScaledVector(from, 1 - p)
      mesh.scale.setScalar(Math.max(p, 0.001))
      mesh.visible = p > 0.001
      built += p / parts.length
    })
    edge.opacity = 0.25 + 0.5 * (1 - built)
    const a = (t / LOOP) * Math.PI * 2
    model.rotation.y = -0.6 + Math.sin(a) * 0.25 + look.x * 0.2
    model.scale.setScalar(1 + hover * 0.04)
    sweep.position.set(Math.sin(a * 2) * 4, 1, 2.5)
    camera.position.set(look.x * 0.8, distance * 0.28 - look.y * 0.8, distance)
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)
  }

  function tick(now) {
    if (!playing || !visible) return
    time += Math.min((now - last) / 1000, 0.05)
    last = now
    look.lerp(mouse, 0.04)
    const r = box.getBoundingClientRect()
    const px = ((mouse.x + 1) / 2) * window.innerWidth
    const py = ((mouse.y + 1) / 2) * window.innerHeight
    hover += ((px > r.left && px < r.right && py > r.top && py < r.bottom ? 1 : 0) - hover) * 0.05
    draw(time)
    frame = requestAnimationFrame(tick)
  }
  const run = () => {
    cancelAnimationFrame(frame)
    if (!playing || !visible) return draw(time)
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const move = (e) => mouse.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
  window.addEventListener('pointermove', move, { passive: true })
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = box
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    distance = 12 * Math.max(1, 1.15 / camera.aspect)
    run()
  })
  resize.observe(box)
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run() })
  seen.observe(box)

  return {
    setPlaying(next) {
      if (next && !playing) time = 0
      playing = next
      run()
    },
    dispose() {
      cancelAnimationFrame(frame)
      resize.disconnect()
      seen.disconnect()
      window.removeEventListener('pointermove', move)
      people.dispose()
      const used = new Set()
      ;[scene, room].forEach((s) => s.traverse((o) => {
        if (o.geometry) used.add(o.geometry)
        if (o.material) [].concat(o.material).forEach((m) => used.add(m))
      }))
      ;[...used, concrete, charcoal, metal, glass, env, pmrem, sun.shadow, renderer].forEach((x) => x.dispose())
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
