// Mo or Toad: the three worlds. Pictures and colors that belong together.
// Sky pictures are full 360 degree pictures: set texture.mapping = EquirectangularReflectionMapping and use them as scene.background.
// Middle of the picture = direction +X, quarter = -Z, three quarters = +Z. sun.dir points TO the sun (it fits the light in the picture).
window.MOW = {
  gate: {
    name: 'Castle Gate', sky: 'art/mo/sky_gate.webp', ground: 'art/mo/ground_gate.webp', tile: 6,
    sand: '#d9703f', fog: ['#f3b58d', 28, 130],
    sun: { dir: [0.55, 0.72, 0.42], color: '#ffe0b0', power: 2.6 },
    sky_light: ['#ffd9c4', '#c8693f', 1.25], glow: '#ff9a4a'
  },
  road: {
    name: 'Dragon Road', sky: 'art/mo/sky_road.webp', ground: 'art/mo/ground_road.webp', tile: 6,
    sand: '#6a2f45', fog: ['#c9566a', 26, 120],
    sun: { dir: [0.93, 0.34, 0.12], color: '#ffa85c', power: 2.5 },
    sky_light: ['#b97ad0', '#7a3440', 1.15], glow: '#ff7a2a'
  },
  tower: {
    name: "Dragon's Tower", sky: 'art/mo/sky_tower.webp', ground: 'art/mo/ground_tower.webp', tile: 6,
    sand: '#2a1626', fog: ['#4a1f3c', 22, 95],
    sun: { dir: [-0.45, 0.78, 0.43], color: '#a9bcff', power: 1.5 },
    sky_light: ['#6f78d8', '#d2502a', 1.2], glow: '#ff5a1f'
  }
};
