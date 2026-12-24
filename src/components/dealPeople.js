import * as THREE from 'three'

export const SHOW = 7 // seconds the engineer and customer are on screen
const ease = (x) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c) }

function makePerson(shirt, isEngineer) {
  const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
  const skin = mat(0x7a4b2e), top = mat(shirt), trousers = mat(0x1f2937), dark = mat(0x111111)
  const root = new THREE.Group()
  const add = (geo, material, y, parent = root, x = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  const limb = (x, y, length, radius, material) => {
    const pivot = new THREE.Group() // swings from hip or shoulder
    pivot.position.set(x, y, 0)
    root.add(pivot)
    add(new THREE.CapsuleGeometry(radius, length - radius * 2, 4, 8), material, -length / 2, pivot)
    return pivot
  }
  const legs = [limb(-0.1, 0.6, 0.6, 0.075, trousers), limb(0.1, 0.6, 0.6, 0.075, trousers)]
  const arms = [limb(-0.22, 1.08, 0.55, 0.055, top), limb(0.22, 1.08, 0.55, 0.055, top)] // [right, left]
  arms.forEach((a) => add(new THREE.SphereGeometry(0.06, 12, 8), skin, -0.55, a))
  add(new THREE.CapsuleGeometry(0.17, 0.26, 4, 12), top, 0.88)
  add(new THREE.SphereGeometry(0.17, 20, 14), skin, 1.32)
  ;[-0.06, 0.06].forEach((x) => add(new THREE.SphereGeometry(0.022, 8, 6), dark, 1.35, root, x, 0.16))
  add(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), mat(0xffffff), 1.28, root, 0, 0.165).rotation.z = Math.PI // smile
  if (isEngineer) {
    const yellow = mat(0xfacc15)
    add(new THREE.SphereGeometry(0.19, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), yellow, 1.39)
    add(new THREE.CylinderGeometry(0.23, 0.23, 0.025, 24), yellow, 1.39)
  } else {
    add(new THREE.SphereGeometry(0.18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), dark, 1.34) // hair
  }
  return { root, legs, arms }
}

function makeBadge() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const g = canvas.getContext('2d')
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 512, 128)
  g.fillStyle = '#111111'
  g.font = '600 60px Inter, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('Deal done ✓', 256, 66)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, depthTest: false }))
  sprite.position.set(0, 0.1, 2.8)
  return { sprite, map }
}

export function createDealPeople(scene) {
  const engineer = makePerson(0xea580c, true)
  const customer = makePerson(0x2563eb, false)
  const badge = makeBadge()
  const group = new THREE.Group()
  group.add(engineer.root, customer.root, badge.sprite)
  scene.add(group)

  // s = seconds since the building was completed, or -1 while it is moving
  function update(s) {
    group.visible = s >= 0
    if (s < 0) return
    const walk = ease(s / 2.2)
    const reach = ease((s - 2.2) / 0.5) * (1 - ease((s - 4.2) / 0.4))
    const happy = ease((s - 4.4) / 0.4)
    const size = ease(s / 0.4) * (1 - ease((s - 6.4) / 0.6))
    const step = s < 2.2 ? Math.sin(s * 9) * 0.5 * (1 - walk * walk) : 0
    const shake = Math.sin(s * 14) * 0.12 * reach
    const jump = Math.abs(Math.sin((s - 4.4) * 6)) * 0.18 * happy

    ;[[engineer, -1, 2.6], [customer, 1, 3.02]].forEach(([p, side, z]) => {
      p.root.position.set(side * (0.49 + 2.7 * (1 - walk)), -1.8 + jump, z)
      p.root.rotation.y = -side * Math.PI * 0.4 * (1 - happy * 0.7) // turn to camera to celebrate
      p.root.scale.setScalar(Math.max(size, 0.001))
      p.legs[0].rotation.x = step
      p.legs[1].rotation.x = -step
      p.arms[0].rotation.set(-step - 1.1 * reach + shake, 0, -2.6 * happy)
      p.arms[1].rotation.set(step, 0, 2.6 * happy)
    })
    badge.sprite.scale.set(1.6, 0.4, 1).multiplyScalar(Math.max(ease((s - 3) / 0.4) * size, 0.001))
  }

  return { update, dispose: () => badge.map.dispose() }
}
