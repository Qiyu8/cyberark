import * as T from '../vendor/three.module.min.js'
import { courtPlane } from './terraces.js'
import { valleyHeight } from './town-valleys.js'

const legends = {
  athens: [
    '月桂书签',
    '林间书匣',
    [
      ['种子', '埋在黑暗里，怀着一整片森林。', '等雨来时，我会发芽。'],
      ['年轮', '树干里的日历，一圈又一圈。', '找一找树桩切面上的纹路。'],
      ['萤火', '我比星星低，在草尖提着灯。', '会飞的小虫也能点亮森林。'],
      ['树根', '朝着地下生长，替树寻找水。', '大风中，我把树留在原地。'],
      ['落叶', '曾在枝头迎风，如今回到泥土。', '秋天的风把我吹下树梢。'],
    ],
  ],
  giza: [
    '日轮罗盘',
    '观星人的行囊',
    [
      ['日晷', '晴日里，一根针用影子报时。', '看太阳在石盘上投下的影子。'],
      ['沙漏', '两座玻璃山，细沙替我数时间。', '倒转我的上下两端，计时便重新开始。'],
      ['北极星', '循我而行，夜里也能找到北方。', '抬头看看北天的星光。'],
      ['风车', '站在山脊，借风的力气磨麦子。', '我的四片翅膀只转不飞。'],
      ['水钟', '没有指针，靠滴水刻下时辰。', '留意壶里水面旁的刻度。'],
    ],
  ],
  beijing: [
    '流光宫灯',
    '夜市匠人的密札',
    [
      ['灯芯', '蜡烛心里的一根线，火焰落脚处。', '点灯时，最先点燃的便是我。'],
      ['河灯', '掌心大的花船，载着愿望顺流去。', '我的灯影映在水里。'],
      ['油纸伞', '竹骨撑起一轮圆月，挡住夜雨。', '收起时细长，撑开时遮雨。'],
      ['天灯', '肚里装满热空气，带着火光升空。', '我的灯火飘向云端。'],
      ['风铃', '檐下无人敲，风来便有声。', '我挂在屋檐下，随风叮当响。'],
    ],
  ],
  rome: [
    '铜狮印玺',
    '城堡守夜人的遗嘱',
    [
      ['吊桥', '跨过护城河，拉起时断了来路。', '我的桥面可以升降。'],
      ['绞盘', '圆轴缠住绳索，转动便能提起重物。', '我在城门旁收紧吊闸的铁索。'],
      ['城垛', '城墙上的石齿，掩护守卫瞭望。', '抬头找塔顶凹凸相间的矮墙。'],
      ['封蜡', '熔化后盖上印记，拆信便会碎裂。', '古堡来信上那枚红色的印痕。'],
      ['吊闸', '我是一排会从门拱落下的铁齿。', '绞盘能让我升起，放人入城。'],
    ],
  ],
  paris: [
    '潮汐怀表',
    '失踪领航员的航海图',
    [
      ['船锚', '船要停下，我却要沉入海底。', '我的铁爪抓住海床。'],
      ['船帆', '我在桅杆上吃饱了风，船便出发。', '水手升起一大片白布。'],
      ['灯塔', '我不出海，却在夜里为船指路。', '光束从港口的高塔上扫过海面。'],
      ['浮标', '守在水面随浪起伏，标出航道。', '我是漂在水上的路标。'],
      ['船舵', '藏在船尾的水下，偏转就能改变航向。', '舵手控制我让船转弯。'],
    ],
  ],
}

// Every lock sits on a walkable cross street, including the bridge over wide canals.
export function treasureRoute(c) {
  const [relic, title, clues] = legends[c.island]
  const seed = Number(c.address.slice(1)) - 1
  const plane = courtPlane(c)
  const points = [
    [-9, 0],
    [0, 9],
    [9, 0],
    [0, -5],
  ].map(([u, v], i) => {
    const x = c.x + u,
      z = c.z + v
    const pos = new T.Vector3(x, valleyHeight(x, z, c.island), z).applyMatrix4(plane)
    const [name, riddle, hint] =
      i === 3
        ? ['宝箱', '三枚印记已集齐，回街口开启宝箱。', '沿指针走回街口。']
        : clues[(seed + i * 2) % clues.length]
    return { pos, name, riddle, hint }
  })
  const order = [seed % 3, (seed + (seed % 2 ? 2 : 1)) % 3, (seed + (seed % 2 ? 1 : 2)) % 3, 3]
  return { points, order, title, relic }
}

// Camera points towards (-sin heading, -cos heading). Rotate the dial in screen space.
export function bearing(dx, dz, heading) {
  return Math.atan2(dx, -dz) + heading
}

function buildTrail(root, route) {
  const stone = new T.MeshStandardMaterial({ color: 0x12404b, flatShading: true })
  const bronze = new T.MeshStandardMaterial({ color: 0xe5a656, metalness: 0.25, roughness: 0.5 })
  const glow = new T.MeshBasicMaterial({ color: 0xffde80 })
  const lit = new T.MeshBasicMaterial({ color: 0x65ffcf })
  const box = new T.BoxGeometry()
  const gem = new T.OctahedronGeometry(0.245)
  const ring = new T.TorusGeometry(0.52, 0.043, 6, 32)
  const base = new T.CylinderGeometry(0.44, 0.57, 0.18, 8)
  const materials = [stone, bronze, glow, lit]
  const mesh = (group, geo, mat, x, y, z, a = 1, b = 1, d = 1) => {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.scale.set(a, b, d)
    group.add(m)
    return m
  }
  const markers = route.points.map(({ name, pos }, index) => {
    const node = new T.Group()
    node.position.copy(pos)
    root.add(node)
    const pivot = new T.Group()
    node.add(pivot)
    let jewel, halo
    if (index < 3) {
      mesh(node, base, stone, 0, 0.08, 0)
      mesh(node, base, bronze, 0, 0.2, 0, 0.93, 0.43, 0.93)
      mesh(node, base, stone, 0, 0.4, 0, 0.63, 1.95, 0.63)
      mesh(node, base, bronze, 0, 0.61, 0, 0.86, 0.51, 0.86)
      halo = mesh(pivot, ring, glow, 0, 0, 0)
      jewel = mesh(pivot, gem, glow, 0, 0, 0, 1, 1.47, 1)
    } else {
      mesh(node, box, stone, 0, 0.37, 0, 1.45, 0.7, 0.86)
      pivot.position.set(0, 0.72, 0.43)
      mesh(pivot, box, stone, 0, 0.18, -0.43, 1.45, 0.36, 0.86)
      for (const x of [-0.54, 0.54]) {
        mesh(node, box, bronze, x, 0.37, 0, 0.13, 0.73, 0.9)
        mesh(pivot, box, bronze, x, 0.19, -0.43, 0.13, 0.4, 0.9)
      }
      mesh(node, box, glow, 0, 0.715, 0, 1.47, 0.047, 0.89)
      for (const z of [-0.45, 0.45]) mesh(node, box, bronze, 0, 0.62, z, 0.25, 0.27, 0.08)
      jewel = mesh(node, gem, lit, 0, 1.66, 0, 1.55, 2, 1.55)
    }
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 96
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#103345'
    ctx.strokeStyle = '#ffdf8e'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(4, 5, 248, 86, 42)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#fff2c2'
    ctx.font = 'bold 51px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(name, 128, 66)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const label = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
    materials.push(label.material)
    node.add(label)
    return { node, pivot, jewel, halo, label }
  })
  return {
    update(step, time, elapsed, p) {
      for (const [i, { node, pivot, jewel, halo, label }] of markers.entries()) {
        node.visible = i < 3 ? step < 3 : step >= 3
        if (!node.visible) continue
        const solved = route.order.indexOf(i) < step
        const d = Math.hypot(p.x - node.position.x, p.z - node.position.z)
        const scale = Math.min(2.9, Math.max(1.22, d * 0.16))
        label.scale.set(scale, scale * 0.375, 1)
        label.position.y = 2.33 + scale * 0.16
        label.visible = !solved
        jewel.rotation.y = time * 1.86
        if (i < 3) {
          pivot.position.y = 1.34 + 0.11 * Math.sin(time * 2.7 + i)
          halo.rotation.y = time * 1.45 + i
          halo.material = jewel.material = solved ? lit : glow
        } else {
          pivot.rotation.x = solved ? Math.min(1.44, elapsed * 2.7) : 0
          jewel.visible = solved
          jewel.position.y = 0.75 + Math.min(1, elapsed) * 1.13 + Math.sin(time * 4) * 0.14
        }
      }
    },
    dispose() {
      for (const m of materials) {
        m.map?.dispose()
        m.dispose()
      }
      for (const g of [box, gem, ring, base]) g.dispose()
      root.clear()
    },
  }
}

export function createExpedition({ scene, toast, tone, save, state, earn = () => {} }) {
  const root = new T.Group()
  root.name = '五岛遗珍'
  const hud = document.createElement('section')
  hud.id = 'expedition'
  hud.hidden = true
  hud.innerHTML = `
  <div><strong></strong><small></small><button type="button" aria-label="暂停寻宝" title="暂停寻宝">×</button></div>
  <p aria-live="polite"></p><div class="exp-compass"></div>
  <button class="exp-touch" type="button"></button>`
  document.body.append(hud)
  const title = hud.querySelector('strong'),
    count = hud.querySelector('small'),
    clue = hud.querySelector('p')
  const compass = hud.querySelector('.exp-compass'),
    action = hud.querySelector('.exp-touch')
  let court,
    route,
    models,
    lastTime = 0,
    opened = -Infinity,
    near = -1,
    step = 0,
    visible = false
  const arrows = []
  const distances = []
  function pause() {
    root.removeFromParent()
    models?.dispose()
    court = models = null
    hud.hidden = true
    visible = false
  }
  function refresh() {
    const complete = step === 4
    title.textContent = complete ? '获得 · ' + route.relic : route.title
    count.textContent = complete ? '遗珍 ' + state.relics.length + '/5' : '铭文 ' + Math.min(step, 3) + '/3'
    clue.textContent = complete
      ? state.relics.length === 5
        ? '五件遗珍齐聚，获得「群岛寻宝家」称号！'
        : '前往其他岛屿，寻找余下的遗珍。'
      : route.points[route.order[step]].riddle
    for (const [i, arrow] of arrows.entries()) {
      arrow.parentElement.hidden = step < 3 ? i === 3 : i !== 3 || complete
      arrow.parentElement.classList.toggle('found', route.order.indexOf(i) < step)
    }
    compass.hidden = complete
    action.hidden = complete
  }
  function journal(c) {
    if (!c?.group || !legends[c.island]) return toast('请先进入一条街道，再开启寻宝。')
    pause()
    if (!state.trails || typeof state.trails !== 'object' || Array.isArray(state.trails)) state.trails = {}
    state.relics = [
      ...new Set(Array.isArray(state.relics) ? state.relics.filter((id) => Object.hasOwn(legends, id)) : []),
    ]
    court = c
    route = treasureRoute(c)
    const saved = state.trails[c.address]
    step = Number.isInteger(saved) && saved >= 0 && saved <= 4 ? saved : 0
    if (step === 4) opened = lastTime - 2
    models = buildTrail(root, route)
    scene.add(root)
    arrows.length = distances.length = 0
    compass.replaceChildren()
    for (const point of route.points) {
      const item = document.createElement('span')
      item.innerHTML = '<i>↑</i>' + point.name + ' <b></b>'
      arrows.push(item.querySelector('i'))
      distances.push(item.querySelector('b'))
      compass.append(item)
    }
    refresh()
    near = -1
    root.visible = false
  }
  function update(c, p, time, heading = 0) {
    if (!court) return
    lastTime = time
    const active = c === court
    if (active !== visible) {
      hud.hidden = !active
      visible = root.visible = active
    }
    if (!visible) return
    models.update(step, time, time - opened, p)
    if (step === 4) return
    near = -1
    for (const [i, { pos }] of route.points.entries()) {
      if (arrows[i].parentElement.hidden || route.order.indexOf(i) < step) continue
      const dist = Math.hypot(pos.x - p.x, pos.y - (p.y ?? pos.y), pos.z - p.z)
      const meters = Math.ceil(dist) + 'm'
      if (distances[i].textContent !== meters) distances[i].textContent = meters
      arrows[i].style.transform = 'rotate(' + bearing(pos.x - p.x, pos.z - p.z, heading) + 'rad)'
      const close = dist < 2.25
      arrows[i].parentElement.classList.toggle('close', close)
      if (close) near = i
    }
    const text =
      near === -1
        ? '靠近谜底再按 Q · 点此看提示'
        : 'Q  ·  ' + (near === 3 ? '开启宝箱' : '点亮「' + route.points[near].name + '」')
    if (action.textContent !== text) action.textContent = text
    action.classList.toggle('ready', near !== -1)
  }
  function interact() {
    if (!visible || step === 4) return false
    const target = route.points[route.order[step]]
    if (near !== route.order[step]) {
      if (near !== -1) tone([247, 196])
      clue.textContent = (near !== -1 ? '再想想 · ' : '提示 · ') + target.hint
      return true
    }
    near = -1
    step++
    state.trails[court.address] = step
    if (step === 4) {
      opened = lastTime
      if (!state.relics.includes(court.island)) state.relics.push(court.island)
      tone([392, 494, 587, 784, 988])
    } else
      tone(
        [
          [330, 392],
          [392, 494],
          [494, 587, 784],
        ][step - 1],
      )
    const reward = earn('land', step === 4 ? 3 : 1)
    if (reward) toast('陆晶 +' + reward + ' · U 打开三界集市')
    save()
    refresh()
    return true
  }
  hud.querySelector('button').onclick = pause
  action.onclick = interact
  return {
    journal,
    update,
    interact,
    dispose() {
      pause()
      hud.remove()
    },
  }
}
