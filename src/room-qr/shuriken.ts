import * as T from 'three'

// Reflections from long strips of light: the highlights follow the grind as
// the blade turns without a cube map, texture downloads or extra passes.
function metal(base: number, sheen: number, polish: number) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      base: { value: new T.Color(base) },
      sheen: { value: new T.Color(sheen) },
      polish: { value: polish },
    },
    vertexShader: `
      varying vec3 n, p;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        p=v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform vec3 base,sheen;
      uniform float polish;
      varying vec3 n,p;
      void main(){
        vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 ray=reflect(vec3(0.,0.,-1.),normal);
        float x=dot(ray,vec3(.88,.42,.16))+.057*p.x-.03*p.y;
        float broad=1.-smoothstep(.0,.49,abs(x+.45));
        float streak=1.-smoothstep(.016,.088,abs(x+.32));
        float rim=pow(1.-abs(normal.z),2.);
        float strip=1.-smoothstep(.06,.23,abs(x-.63));
        vec3 c=base*(.5+.55*ray.y+.45*ray.z)+sheen*(.32*broad+.56*strip+.09*rim+streak*polish);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
}

// Four quadratic arcs meet at the tips, like the star on the remote.
// The front and back have a raised spine and a separate silver cutting edge.
export function shuriken() {
  const blade = new T.Group()
  const steel = metal(0xc8c4df, 0xfff9ec, 1.6)
  const shadow = metal(0x191334, 0x8474bb, 0.48)
  const purple = metal(0x5921ac, 0xbd8aff, 0.88)
  const gold = metal(0xe29451, 0xffe5a4, 1.15)
  const line = new T.MeshBasicMaterial({ color: 0x231444, side: T.DoubleSide })
  const facets = [steel, shadow, purple, line, gold]
  const buffers = facets.map(() => [] as number[])
  function quad(material: number, a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) {
    buffers[material].push(
      ...a.toArray(),
      ...b.toArray(),
      ...c.toArray(),
      ...a.toArray(),
      ...c.toArray(),
      ...d.toArray(),
    )
  }
  const vertex = (x: number, y: number, z: number, angle: number) =>
    new T.Vector3(
      x * Math.cos(angle) - y * Math.sin(angle),
      y * Math.cos(angle) + x * Math.sin(angle),
      z,
    )
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    for (const dir of [-1, 1]) {
      function section(t: number, face: number) {
        const u = 1 - t
        const x = 3.58 * u * u + 0.88 * t * u,
          y = 3.58 * t * t + 0.88 * t * u
        const side = t < 0.5 ? 1 : -1
        const h = Math.sin(Math.PI * t)
        const v = (k: number, z: number) => vertex(x * k, y * k, z * face, angle)
        const radius = Math.hypot(x, y)
        const core = 0.61 / radius
        return [
          v(1, 0.035),
          v(1 - 0.155 * h, 0.105 * h + 0.035),
          v(1 - 0.175 * h, 0.105 * h + 0.035),
          v(1 - 0.249 * h, 0.185 * h + 0.035),
          v(core, 0.29 + side * Math.sin(2 * Math.PI * t) * 0.048),
        ]
      }
      const count = 48
      for (let j = 0; j < count; j++) {
        const a = section(j / count, dir),
          b = section((j + 1) / count, dir)
        for (let k = 0; k < 4; k++) {
          const mat = [0, 3, j < count / 2 ? 1 : 2, j < count / 2 ? 2 : 1][k]
          quad(mat, a[k], b[k], b[k + 1], a[k + 1])
        }
        if (dir === 1)
          quad(3, b[0], a[0], section(j / count, -1)[0], section((j + 1) / count, -1)[0])
      }
    }
    const v = (x: number, y: number, z: number) => vertex(x, y, z, angle)
    // Fine inlaid rhombus along the centre ridge of each blade.
    quad(4, v(1.09, 0, 0.33), v(1.32, 0.074, 0.33), v(2.22, 0, 0.22), v(1.32, -0.074, 0.33))
  }
  for (const [i, material] of facets.entries()) {
    const geometry = new T.BufferGeometry()
    // Smooth each forged surface without blending across the bevels.
    const vertices = new Map<string, number>()
    const positions: number[] = [],
      indices: number[] = []
    for (let j = 0; j < buffers[i].length; j += 3) {
      const point = buffers[i].slice(j, j + 3)
      const key = point.map((x) => Math.round(x * 1e5)).join(',')
      if (!vertices.has(key)) {
        vertices.set(key, positions.length / 3)
        positions.push(...point)
      }
      indices.push(vertices.get(key)!)
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = true
    blade.add(mesh)
  }
  function collar(r1: number, r2: number, z: number, material: T.Material) {
    const ring = new T.Mesh(new T.RingGeometry(r1, r2, 96), material)
    ring.position.z = z
    blade.add(ring)
  }
  function trim(radius: number, width: number, z: number, material: T.Material) {
    const rim = new T.Mesh(new T.TorusGeometry(radius, width, 12, 80), material)
    rim.position.z = z
    blade.add(rim)
  }
  collar(0.39, 1.05, 0.324, shadow)
  collar(0.52, 0.96, 0.34, purple)
  collar(0.565, 0.72, 0.36, shadow)
  trim(0.996, 0.042, 0.34, steel)
  trim(0.77, 0.015, 0.36, steel)
  trim(0.49, 0.075, 0.365, gold)
  const bore = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.72, 64, 1, true), shadow)
  bore.rotation.x = Math.PI / 2
  blade.add(bore)
  return blade
}

export function seal() {
  const group = new T.Group()
  const ink = new T.MeshBasicMaterial({ color: 0xa28aff, transparent: true })
  for (const [r, width] of [
    [2.39, 0.028],
    [2.15, 0.04],
    [1.63, 0.016],
  ]) {
    const ring = new T.Mesh(new T.RingGeometry(r, r + width, 96), ink)
    group.add(ring)
  }
  const marks = new T.InstancedMesh(new T.PlaneGeometry(0.046, 0.13), ink, 60)
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30
    const pen = new T.Object3D()
    pen.rotation.z = a
    pen.position.set(-2.29 * Math.sin(a), 2.29 * Math.cos(a), 0)
    if (i % 5 === 0) pen.scale.x = 2
    pen.updateMatrix()
    marks.setMatrixAt(i, pen.matrix)
  }
  group.add(marks)
  group.rotation.x = -Math.PI / 2
  group.position.y = 0.03
  return { group, ink }
}
