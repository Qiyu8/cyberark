export const themes = {
  beijing: {
    name: '滨水夜市',
    spot: '河灯台',
    action: '放飞天灯',
    effect: '灯火升空，河面映出点点金光',
    icon: '灯',
    ink: '#7e3047',
  },
  giza: {
    name: '山坡小镇',
    spot: '山顶风车',
    action: '启动风车',
    effect: '迎风的叶片开始加速，扬起一阵麦穗',
    icon: '风',
    ink: '#9b541f',
  },
  rome: {
    name: '古堡街区',
    spot: '城门绞盘',
    action: '升起吊闸',
    effect: '城门吊闸升起，通往城堡的街道敞开',
    icon: '堡',
    ink: '#563657',
  },
  athens: {
    name: '森林村落',
    spot: '林间树屋',
    action: '唤醒萤火虫',
    effect: '萤火虫从树根飞起，照亮树屋',
    icon: '林',
    ink: '#205942',
  },
  paris: {
    name: '海港集市',
    spot: '港口灯塔',
    action: '点亮灯塔',
    effect: '灯塔正在引航，帆船驶向石桥',
    icon: '帆',
    ink: '#1b516c',
  },
}
export const hasStalls = (c) => c.island === 'beijing' || c.island === 'paris'
export const bankSide = (c) => (Math.round(c.x / 36) % 2 ? 1 : -1)
export function landmark(c) {
  const side = bankSide(c)
  return { x: c.x + side * 3.75, z: c.z + 4.55 }
}
export function viewingPoint(c) {
  const { x, z } = landmark(c)
  return { x: x - bankSide(c) * 2.15, z: z - 2.25 }
}
