import * as T from '../vendor/three.module.min.js'

// The restorer faces local +Z. One set of instances per shape keeps the tiny
// pieces of her spectacles, chatelaine and brush case cheap to animate.
export function buildStoryNpc(court, quest) {
  const musician = quest?.id === 'melody',
    scientist = quest?.id === 'optics',
    keeper = quest?.id === 'chronicle'

  const x = court.x + 1.62
  const z = court.z - 14.35
  const group = new T.Group()
  group.name = quest ? quest.role + ' · ' + quest.npc : '名画修复师 · 林岚'
  group.position.set(x, 0.045, z)
  const shape = {
    oval: new T.SphereGeometry(1, 16, 12),
    block: new T.BoxGeometry(1, 1, 1),
    tube: new T.CylinderGeometry(1, 1, 1, 14),
    flare: new T.CylinderGeometry(0.64, 1, 1, 18),
    rim: new T.TorusGeometry(1, 0.075, 6, 22),
  }
  const fabric = new T.MeshStandardMaterial({ roughness: 0.8 })
  const parts = new Map()
  const transform = new T.Object3D()
  function bone(parent, x, y, z) {
    const node = new T.Object3D()
    node.position.set(x, y, z)
    parent.add(node)
    return node
  }
  function add(type, joint, tint, x, y, z, w, h, d, rz = 0, rx = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(rx, 0, rz)
    transform.updateMatrix()
    if (!parts.has(type)) parts.set(type, [])
    parts.get(type).push({ joint, tint, local: transform.matrix.clone() })
  }
  const ball = (...args) => add('oval', ...args)
  const box = (...args) => add('block', ...args)
  const tube = (...args) => add('tube', ...args)
  const hair = keeper ? 0x80523b : scientist ? 0x293140 : musician ? 0x522839 : 0x332036,
    sheen = 0x533246,
    skin = 0xffc498,
    silk = 0xffe9bc,
    jade = musician ? 0x74376c : scientist ? 0xdef0fa : keeper ? 0xa94a25 : 0x18716e,
    ink = musician ? 0x321b49 : keeper ? 0x512822 : 0x113d49,
    gold = 0xffbb47,
    red = musician ? 0xd79742 : scientist ? 0x148a97 : keeper ? 0x197071 : 0xbd392f
  const root = new T.Object3D()
  const body = bone(root, 0, 0.77, 0)
  const head = bone(body, 0, 0.65, 0.012)
  const eyes = bone(head, 0, 0.008, 0.226)
  const arm = bone(body, 0.24, 0.381, 0)
  const elbow = bone(arm, 0, -0.23, 0)
  const other = bone(body, -0.244, 0.38, 0)
  other.rotation.z = -0.176
  const book = bone(other, 0, -0.427, 0.09)
  book.rotation.x = -0.46
  for (const s of [-1, 1]) {
    tube(root, ink, s * 0.116, 0.326, 0, 0.074, 0.475, 0.076)
    ball(root, hair, s * 0.116, 0.077, 0.037, 0.092, 0.078, 0.15)
    tube(root, 0x975938, s * 0.116, 0.033, 0.042, 0.094, 0.049, 0.152)
    tube(root, hair, s * 0.116, 0.17, 0, 0.09, 0.144, 0.09)
    tube(root, gold, s * 0.116, 0.221, 0, 0.091, 0.02, 0.091)
    ball(head, skin, s * 0.249, -0.017, 0, 0.048, 0.065, 0.043)
    ball(head, gold, s * 0.258, -0.096, 0.018, 0.024, 0.036, 0.024)
    ball(head, hair, s * 0.22, 0.056, 0.098, 0.045, 0.155, 0.076, -s * 0.125)
    ball(head, 0xee967d, s * 0.148, -0.066, 0.177, 0.037, 0.018, 0.01)
    ball(eyes, hair, s * 0.092, 0, 0, 0.023, 0.039, 0.016)
    ball(eyes, 0xffffff, s * 0.092 + 0.008, 0.014, 0.014, 0.008, 0.011, 0.006)
    ball(head, hair, s * 0.092, 0.09, 0.21, 0.044, 0.01, 0.009, -s * 0.09)
    add('rim', head, 0xa25924, s * 0.093, 0.007, 0.245, 0.079, 0.071, 0.085)
    box(head, gold, s * 0.186, 0.023, 0.226, 0.03, 0.015, 0.045)
  }
  box(head, gold, 0, 0.02, 0.25, 0.036, 0.011, 0.012)
  ball(head, skin, 0, 0.023, 0, 0.257, 0.272, 0.24)
  ball(head, 0xed9665, 0, -0.044, 0.236, 0.018, 0.016, 0.015)
  ball(head, 0xa64540, 0, -0.096, 0.219, 0.034, 0.009, 0.009)
  ball(head, hair, 0, 0.087, -0.052, 0.287, 0.294, 0.265)
  ball(head, hair, -0.081, 0.196, 0.15, 0.198, 0.095, 0.1, 0.35)
  ball(head, sheen, 0.146, 0.179, 0.126, 0.137, 0.087, 0.086, -0.65)
  if (musician) {
    add('rim', head, ink, 0, 0.072, 0, 0.286, 0.27, 0.26)
    for (const side of [-1, 1]) {
      ball(head, ink, side * 0.278, 0, 0, 0.065, 0.117, 0.105)
      ball(head, gold, side * 0.31, 0, 0, 0.045, 0.085, 0.075)
      ball(head, jade, side * 0.33, 0, 0, 0.03, 0.063, 0.054)
    }
  } else if (scientist) {
    for (const side of [-1, 1]) {
      add('rim', head, red, side * 0.096, 0.01, 0.244, 0.095, 0.084, 0.24)
      box(head, ink, side * 0.208, 0.027, 0.141, 0.036, 0.035, 0.19)
    }
    for (let j = -2; j <= 2; j++) ball(head, hair, j * 0.076, 0.237, 0.008, 0.088, 0.112, 0.136, j * 0.12)
  } else if (keeper) {
    tube(head, ink, 0, 0.194, 0, 0.374, 0.042, 0.344)
    tube(head, red, 0, 0.276, 0, 0.277, 0.138, 0.267)
    tube(head, gold, 0, 0.225, 0, 0.28, 0.024, 0.269)
    ball(head, gold, 0, 0.361, 0, 0.052, 0.041, 0.052)
    for (const s of [-1, 1]) ball(head, hair, s * 0.049, -0.086, 0.222, 0.073, 0.023, 0.03, -s * 0.22)
  } else {
    ball(head, jade, -0.04, 0.342, -0.131, 0.149, 0.056, 0.148)
    ball(head, hair, -0.04, 0.427, -0.14, 0.161, 0.127, 0.151)
    tube(head, gold, 0, 0.39, -0.115, 0.012, 0.508, 0.012, -1.195)
    ball(head, red, 0.197, 0.47, -0.115, 0.041, 0.041, 0.041)
  }
  // Porcelain-lined work coat, silk kerchief and a pocket of fine brushes.
  add('flare', body, jade, 0, -0.125, 0, 0.314, 0.46, 0.223)
  tube(body, ink, 0, -0.346, 0, 0.316, 0.046, 0.223)
  tube(body, gold, 0, -0.327, 0, 0.314, 0.011, 0.224)
  tube(body, jade, 0, 0.248, 0, 0.23, 0.344, 0.157)
  ball(body, jade, 0, 0.39, 0, 0.25, 0.106, 0.158)
  tube(body, skin, 0, 0.484, 0, 0.095, 0.13, 0.096)
  tube(body, red, 0, 0.457, 0, 0.144, 0.082, 0.143)
  ball(body, red, -0.084, 0.372, 0.163, 0.049, 0.104, 0.037, -0.46)
  ball(body, gold, -0.051, 0.423, 0.159, 0.041, 0.04, 0.04)
  box(body, silk, 0, 0.207, 0.152, 0.251, 0.267, 0.023)
  box(body, silk, 0, -0.094, 0.192, 0.294, 0.38, 0.032, 0, -0.142)
  tube(body, 0x83402c, 0, 0.068, 0, 0.246, 0.082, 0.199)
  box(body, gold, 0, 0.068, 0.203, 0.089, 0.064, 0.012)
  if (musician) {
    for (let i = -3; i <= 3; i++) box(body, i % 2 ? ink : silk, i * 0.032, 0.086, 0.21, 0.03, 0.07, 0.013)
  } else if (keeper) {
    add('rim', body, gold, 0, 0.155, 0.22, 0.076, 0.076, 0.14)
    box(body, ink, 0, 0.18, 0.221, 0.009, 0.057, 0.009)
  } else
    for (let i = -1; i < 2; i++) {
      tube(body, 0xb56135, i * 0.046, -0.06, 0.235, 0.009, 0.158, 0.009, -i * 0.19)
      ball(body, [red, ink, jade][i + 1], i * 0.061, 0.028, 0.233, 0.014, 0.032, 0.015, -i * 0.19)
    }
  box(body, 0xb57548, 0, -0.149, 0.239, 0.192, 0.126, 0.029)
  for (const shoulder of [arm, other]) {
    ball(shoulder, jade, 0, -0.095, 0, 0.096, 0.178, 0.095)
    tube(shoulder, gold, 0, -0.21, 0, 0.081, 0.019, 0.081)
  }
  for (const [joint, top] of [
    [elbow, 0],
    [other, -0.23],
  ]) {
    tube(joint, silk, 0, top - 0.075, 0, 0.069, 0.18, 0.07)
    tube(joint, ink, 0, top - 0.154, 0, 0.073, 0.032, 0.072)
    ball(joint, skin, 0, top - 0.22, 0, 0.062, 0.086, 0.052)
    ball(joint, skin, -0.05, top - 0.204, 0.031, 0.022, 0.05, 0.026, -0.5)
  }
  box(book, ink, 0, 0, 0, 0.262, 0.305, 0.069)
  box(book, silk, 0, 0, 0, 0.253, 0.293, 0.072)
  box(book, red, 0, 0, 0.042, 0.265, 0.305, 0.013)
  box(book, gold, 0, 0, 0.05, 0.092, 0.092, 0.006, Math.PI / 4)
  const matrix = new T.Matrix4()
  const batches = []
  for (const [type, records] of parts) {
    const mesh = new T.InstancedMesh(shape[type], fabric, records.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.35)
    mesh.castShadow = mesh.receiveShadow = true
    records.forEach((part, i) => mesh.setColorAt(i, new T.Color(part.tint)))
    batches.push({ records, mesh })
    group.add(mesh)
  }
  let last,
    greeted = 0
  root.rotation.y = -2
  function update(time, p) {
    const dt = last == null ? 0 : Math.min(0.1, Math.max(time - last, 0))
    last = time
    const dx = p.x - x,
      dz = p.z - z,
      distance = Math.hypot(dx, dz)
    const target = distance < 5 && distance > 0.05 ? Math.atan2(dx, dz) : -2
    const angle = target - root.rotation.y
    root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-8 * dt))
    if (distance < 3.5) greeted += dt
    else if (distance > 4) greeted = 0
    const wave = T.MathUtils.smoothstep(greeted, 0, 0.4) * (1 - T.MathUtils.smoothstep(greeted, 1.65, 2.2))
    const breath = Math.sin(time * 2.36)
    body.position.y = 0.77 + 0.009 * breath
    head.rotation.x = 0.038 * breath - 0.069 * wave
    head.rotation.z = 0.057 * Math.sin(time * 1.46)
    eyes.scale.y = Math.min(1, Math.abs(((time + 1.73) % 4.9) - 2.45) * 13 + 0.02)
    arm.rotation.z = 0.18 + 0.97 * wave
    elbow.rotation.z = wave * (1.61 + 0.44 * Math.sin(time * 9))
    elbow.rotation.x = -0.19 + 0.05 * breath
    other.rotation.x = -0.12 + 0.035 * breath
    root.updateMatrixWorld(true)
    for (const { mesh, records } of batches) {
      records.forEach(({ joint, local }, i) =>
        mesh.setMatrixAt(i, matrix.multiplyMatrices(joint.matrixWorld, local)),
      )
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  update(0, { x: court.x, z: court.z - 15.15 })
  last = undefined
  return {
    group,
    x,
    z,
    update,
    dispose() {
      for (const { mesh } of batches) mesh.dispose()
      for (const geometry of Object.values(shape)) geometry.dispose()
      fabric.dispose()
      group.removeFromParent()
      group.clear()
    },
  }
}

// One conversation is tied to a single quest snapshot. Only explicit choices
// invoke a quest transition. Reading optional branches has no side effects.
export function storyDialogue({ open, stage, accept, claim, travel, close }) {
  const pages = {
    offer: [
      '林岚把细笔搁回围裙口袋，向你招手。',
      '你听见了吗？什么声音都没有。以前每到整点，那只黄铜星盘就会响三声。昨晚我擦完玻璃，它却停了。能帮我重启它吗？',
      [
        ['我来帮你，先从哪里找起？', 'accept'],
        ['你试过修理它吗？', 'past'],
        ['我想先逛逛。', 'close'],
      ],
    ],
    past: [
      '她摊开手心，指尖还沾着一点金粉。',
      '我怕刮花刻度，没敢硬拧。师父留下的纸条上只有一句话，叫我「去有风的夜空里找图纸」。这间展厅里，你觉得哪片天空像在流动？',
      [
        ['我想去找那张图纸。', 'accept'],
        ['再说说星盘的事。', 'offer'],
        ['我再想想。', 'close'],
      ],
    ],
    seek: [
      '她望向展厅里的蓝色夜空。',
      '去《星夜》的展台看看。师父在画框背面刻过一张星盘图纸。靠近展台，把图纸拓印下来，我们就知道怎么转动星盘了。',
      [
        ['带我去《星夜》展台。', 'travel'],
        ['为什么选了这幅画？', 'painting'],
        ['我自己去找。', 'close'],
      ],
    ],
    painting: [
      '林岚用手指在空中画了一道弧线。',
      '试着让目光沿天上的笔触走。是不是绕了一圈，又落回屋顶？师父爱拿这幅画教我认方向，说每个看画的人都有自己的罗盘。',
      [
        ['回到图纸的事。', 'seek'],
        ['我去看看。', 'close'],
      ],
    ],
    align: [
      '林岚抚平了图纸的卷边。',
      '三个环要各自对准一处景物。把图纸当作地图，上北下南，左西右东。等刻度都对上，把匣子里的星芯带给我，好吗？',
      [
        ['带我去星盘。', 'travel'],
        ['外环、中环和内环怎么区分？', 'rings'],
        ['我去试试看。', 'close'],
      ],
    ],
    rings: [
      '她从图纸边缘往里画了三个圈。',
      '先看外环的月亮，再看中环的柏树，最后看内环的村庄。它们分别靠近画面的哪一边？',
      [
        ['我想自己试。', 'travel'],
        ['还是拿不准，能帮我对一遍吗？', 'solution'],
        ['回到刚才的话题。', 'align'],
      ],
    ],
    solution: [
      '她把图纸举到画前，逐一比对。',
      '月亮在右，外环指东。柏树在左，中环指西。村庄在下，内环指南。你来转动它们吧。',
      [
        ['去星盘验证。', 'travel'],
        ['我记住了。', 'close'],
      ],
    ],
    return: [
      '林岚的手停在半空，随即笑了起来。',
      '你把星芯找回来了！只要将它装回底座，星盘就能重新报时。师父说，找回星芯的人应该戴上这枚「星盘守望者」徽章。',
      [
        ['交还星芯，收下徽章。', 'claim'],
        ['稍等，我还想再看看星芯。', 'close'],
      ],
    ],
    awarded: [
      '林岚将星芯嵌入底座。三声清亮的钟鸣先后响起。',
      '听见了吗？第一声是月亮，第二声是柏树，第三声是睡着的村庄。谢谢你，星盘守望者。徽章我替你别在背包上了。',
      [
        ['我还想再聊聊。', 'work'],
        ['再见，林岚。', 'close'],
      ],
    ],
    done: [
      '她向你点点头。',
      '欢迎回来，星盘守望者。今天我把画架往后挪了半步，又在那片夜空里发现了一道以前没留意的蓝。',
      [
        ['你还在修复什么？', 'work'],
        ['下次再聊，林岚。', 'close'],
      ],
    ],
    work: [
      '林岚拿起一柄细笔。',
      '一幅老画的边角掉了颜色。我得先分清哪些是磨损，哪些是画家故意留下的空白。每次落笔前，都要比上一次看得更仔细些。',
      [['祝你顺利。', 'close']],
    ],
  }
  function show(id) {
    const [action, line, choices] = pages[id]
    open(
      '林岚',
      '世界名画　/　驻馆修复师',
      `
    <section class="restorerStory">
      <div class="restorerAside"><svg viewBox="0 0 88 88" width="68" height="68" aria-hidden="true">
        <circle cx="44" cy="44" r="43" fill="#133c45" stroke="#e5be77"/>
        <circle cx="44" cy="44" r="39" fill="none" stroke="#cdb67c" stroke-dasharray="1 4"/>
        <path fill="#268884" d="M15 74Q44 43 73 74Q45 98 15 74"/>
        <path fill="#fff0c8" d="M31 67H57L59 83Q44 89 29 83Z"/>
        <path fill="#ca4733" d="M28 61H60L42 71Z"/>
        <g fill="#382637"><circle cx="44" cy="39" r="26"/><circle cx="39" cy="14" r="11"/></g>
        <path stroke="#eec15f" stroke-width="2" d="M21 24L60 9"/>
        <circle fill="#e98a4d" cx="60" cy="9" r="3"/>
        <path fill="#ffce9e" d="M23 39Q42 36 51 24L65 39Q65 63 44 64Q23 63 23 39"/>
        <g fill="none" stroke="#94482b" stroke-width="1.6"><circle cx="34" cy="44" r="8"/><circle cx="54" cy="44" r="8"/><path d="M42 43H46M40 55Q44 58 48 55"/></g>
        <g fill="#382637"><circle cx="34" cy="44" r="2"/><circle cx="54" cy="44" r="2"/></g>
        <path fill="#ffc552" d="M44 64L49 69L44 74L39 69Z"/>
      </svg><em>${action}</em></div>
      <p>${line}</p>
      ${choices.map(([label, target], i) => `<button class="btn" data-reply="${target}"><span>${i === 0 ? '◆' : '◇'}</span>${label}</button>`).join('')}
    </section>`,
    )
    const story = document.querySelector('#content .restorerStory')
    story.onclick = (event) => {
      const target = event.target.closest('[data-reply]')?.dataset.reply
      if (!target) return
      if (target === 'close') return close()
      if (target === 'travel') return travel()
      if (target === 'accept') return accept() !== false && story.isConnected && show('seek')
      if (target === 'claim') return claim() !== false && story.isConnected && show('awarded')
      show(target)
    }
    story.querySelector('button').focus({ preventScroll: true })
  }
  show(stage)
}
