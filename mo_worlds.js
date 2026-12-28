// mo_worlds.js  the three places of "Mo or Toad": pictures and colors that belong together.
// Sky pictures: 360 degrees, 2048 x 1024, horizon in the middle row, edges fit. They are made for a ball seen from inside (three.js SphereGeometry, BackSide):
// gate: castle toward +z, red mountains toward -z, two moons toward +x+z | road: low sun toward +x-z (sun.dir points there), castle toward -z | tower: castle with lit windows and the Earth toward -z, lava mountains toward +z
// Grounds: 1024, repeat without a seam every `tile` metres; ground_n = relief for the light (normalMap, 512), ground_glow = only the glowing cracks (emissiveMap with a white emissive, 512). Both are extras: everything works without them
window.MOW = {
  gate: {
    name: 'The old gate', sky: 'art/mo/sky_gate.webp', ground: 'art/mo/ground_gate.webp', ground_n: 'art/mo/ground_gate_n.webp', tile: 6, sand: '#d5764a', fog: ['#edb78c', 40, 175],
    sun: { dir: [0.5, 0.7, 0.55], color: '#ffe6bd', power: 2.9 }, sky_light: ['#ffd9c0', '#c9694a', 1.1], glow: '#ff9a4a'
  },
  road: {
    name: 'The sunset road', sky: 'art/mo/sky_road.webp', ground: 'art/mo/ground_road.webp', ground_n: 'art/mo/ground_road_n.webp', tile: 6, sand: '#a34d3d', fog: ['#ff9b57', 40, 200],
    sun: { dir: [0.75, 0.42, -0.66], color: '#ffb274', power: 3 }, sky_light: ['#c794d6', '#94434a', 1.15], glow: '#ff7a2a'
  },
  tower: {
    name: 'The lava tower', sky: 'art/mo/sky_tower.webp', ground: 'art/mo/ground_tower.webp', ground_n: 'art/mo/ground_tower_n.webp', ground_glow: 'art/mo/ground_tower_glow.webp', tile: 6, sand: '#8a3440', fog: ['#9e4b61', 45, 170],
    sun: { dir: [-0.5, 0.75, -0.6], color: '#b9c6ff', power: 1.7 }, sky_light: ['#7780dc', '#e0562e', 1.3], glow: '#ff5a1f'
  }
};
