export const TILE_TYPES = {
  START: 'start',
  NORMAL: 'normal',
  MINIGAME: 'minigame',
  RETREAT: 'retreat',
  BOOST: 'boost',
  DOUBLE_DICE: 'double_dice',
  GOLD_DICE: 'gold_dice',
  GATE: 'gate',
  CHAOS: 'chaos',
  SUMMIT: 'summit',
};

export const MINIGAME_META = {
  what_would: { label: '¿Qué haría?', color: '#2563eb', emissive: '#1d4ed8', icon: '🤔' },
  spicy: { label: 'Modo Spicy', color: '#e11d48', emissive: '#be123c', icon: '🌶️' },
  trivia: { label: 'Info General', color: '#10b981', emissive: '#059669', icon: '🧠' },
  majority: { label: 'La Mayoría', color: '#9333ea', emissive: '#7e22ce', icon: '👥' },
};

export const TILE_META = {
  start: { label: 'Salida', color: '#64748b', emissive: '#334155' },
  normal: { label: 'Casilla', color: '#38bdf8', emissive: '#0284c7' },
  minigame: { label: 'Minijuego', color: '#10b981', emissive: '#059669' },
  retreat: { label: 'Trampa', color: '#dc2626', emissive: '#b91c1c' },
  boost: { label: 'Atajo', color: '#eab308', emissive: '#ca8a04' },
  double_dice: { label: 'Doble Dado', color: '#f97316', emissive: '#c2410c' },
  gold_dice: { label: 'Dado Dorado', color: '#d97706', emissive: '#b45309' },
  gate: { label: 'Puente', color: '#78350f', emissive: '#451a03' },
  chaos: { label: 'Caos', color: '#ec4899', emissive: '#be185d' },
  summit: { label: 'La Cumbre', color: '#f59e0b', emissive: '#d97706' },
};

export const SHOP_ITEMS = [
  {
    id: 'push_back_2',
    name: 'Empujón -2',
    cost: 140,
    target: 'other',
    delta: -2,
    desc: 'Hace retroceder 2 casillas al rival antes de su tiro.',
  },
  {
    id: 'curse_dice',
    name: 'Dado Maldito (1-3)',
    cost: 160,
    target: 'other',
    desc: 'El rival solo podrá sacar 1, 2 o 3 en su próximo turno.',
  },
  {
    id: 'push_back_4',
    name: 'Patada -4',
    cost: 260,
    target: 'other',
    delta: -4,
    desc: 'Echa 4 casillas atrás al rival antes de que tire.',
  },
  {
    id: 'buy_gold_dice',
    name: 'Dado Dorado (4-6)',
    cost: 110,
    target: 'self',
    desc: 'Te garantiza sacar 4, 5 o 6 en tu próximo turno.',
  },
  {
    id: 'buy_double_dice',
    name: 'Doble Dado (2x)',
    cost: 130,
    target: 'self',
    desc: 'Tiras 2 dados a la vez (hasta 12) — clave para cruzar el Muro 10+.',
  },
];

export const PLAYER_COLORS = [
  { id: 'coral', name: 'Coral', hex: '#ff4d6d', outfit: 'luchador', outfitName: 'Luchador' },
  { id: 'sky', name: 'Cielo', hex: '#00a8ff', outfit: 'baby', outfitName: 'Bebé Gigante' },
  { id: 'gold', name: 'Oro', hex: '#ffb703', outfit: 'king', outfitName: 'Rey Horrendo' },
  { id: 'emerald', name: 'Esmeralda', hex: '#2ec4b6', outfit: 'tourist', outfitName: 'Guiri Playa' },
  { id: 'violet', name: 'Violeta', hex: '#9b5de5', outfit: 'wizard', outfitName: 'Mago Cutre' },
  { id: 'orange', name: 'Naranja', hex: '#fb5607', outfit: 'builder', outfitName: 'Obrero VIP' },
  { id: 'pink', name: 'Rosa', hex: '#f15bb5', outfit: 'tuxedo', outfitName: 'Gala Disco' },
  { id: 'lime', name: 'Lima', hex: '#70e000', outfit: 'cow', outfitName: 'Vaca Loca' },
  { id: 'cyan', name: 'Turquesa', hex: '#06b6d4', outfit: 'mermaid', outfitName: 'Sirena Cutre' },
  { id: 'crimson', name: 'Rojo', hex: '#dc2626', outfit: 'hotdog', outfitName: 'Perrito Caliente' },
];

// Definitive 70 custom hand-placed tiles on the 1.5x Cartoon Island Diorama!
const RAW_TILES = [
  {
    "pos": [
      6.33,
      1.81,
      3.24
    ],
    "rot": [
      -180,
      30,
      -180
    ],
    "radius": 0.56,
    "type": "start",
    "value": 0
  },
  {
    "pos": [
      6.29,
      1.81,
      4.49
    ],
    "rot": [
      -180,
      46,
      -180
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      5.52,
      1.77,
      5.25
    ],
    "rot": [
      -180,
      54,
      -180
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      4.44,
      1.76,
      5.67
    ],
    "rot": [
      -180,
      59,
      -180
    ],
    "radius": 0.24,
    "type": "normal",
    "value": 0
  },
  {
    "pos": [
      3.14,
      1.76,
      5.86
    ],
    "rot": [
      -180,
      82,
      -180
    ],
    "radius": 0.24,
    "type": "boost",
    "value": 2
  },
  {
    "pos": [
      1.96,
      1.76,
      6.4
    ],
    "rot": [
      -180,
      77,
      -180
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      0.79,
      1.76,
      6.3
    ],
    "rot": [
      0,
      90,
      0
    ],
    "radius": 0.24,
    "type": "chaos",
    "value": 0
  },
  {
    "pos": [
      -0.3,
      1.76,
      6.7
    ],
    "rot": [
      0,
      89,
      0
    ],
    "radius": 0.24,
    "type": "normal",
    "value": 0
  },
  {
    "pos": [
      -1.42,
      1.76,
      6.24
    ],
    "rot": [
      0,
      84,
      0
    ],
    "radius": 0.24,
    "type": "retreat",
    "value": -2
  },
  {
    "pos": [
      -2.64,
      1.84,
      5.74
    ],
    "rot": [
      87,
      77,
      -91
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "majority",
    "value": 0
  },
  {
    "pos": [
      -3.78,
      2.32,
      5.96
    ],
    "rot": [
      110,
      84,
      -114
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      -4.91,
      2.51,
      5.71
    ],
    "rot": [
      61,
      74,
      -68
    ],
    "radius": 0.24,
    "type": "double_dice",
    "value": 0
  },
  {
    "pos": [
      -6,
      2.84,
      5.55
    ],
    "rot": [
      31,
      55,
      -33
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      -7.06,
      3.29,
      5.2
    ],
    "rot": [
      0,
      41,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      -6.61,
      3.28,
      3.8
    ],
    "rot": [
      0,
      -24,
      0
    ],
    "radius": 0.24,
    "type": "chaos",
    "value": 0
  },
  {
    "pos": [
      -5.61,
      3.28,
      3.21
    ],
    "rot": [
      0,
      13,
      0
    ],
    "radius": 0.24,
    "type": "boost",
    "value": 2
  },
  {
    "pos": [
      -4.54,
      3.28,
      3.73
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "retreat",
    "value": -4
  },
  {
    "pos": [
      -3.7,
      3.28,
      3.09
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "majority",
    "value": 0
  },
  {
    "pos": [
      -3.1,
      3.28,
      2.22
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      -2.24,
      3.22,
      1.47
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.28,
    "type": "gate",
    "value": 4
  },
  {
    "pos": [
      -1.23,
      3.25,
      0.41
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      -2.43,
      2.49,
      0.03
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "gold_dice",
    "value": 0
  },
  {
    "pos": [
      -3.16,
      2.49,
      -1.02
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      -3.72,
      2.49,
      -2.31
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "retreat",
    "value": -2
  },
  {
    "pos": [
      -3.86,
      2.49,
      -3.71
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "majority",
    "value": 0
  },
  {
    "pos": [
      -4.43,
      2.49,
      -4.8
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "chaos",
    "value": 0
  },
  {
    "pos": [
      -4.56,
      2.49,
      -5.94
    ],
    "rot": [
      0,
      -31,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      -3.74,
      2.48,
      -6.76
    ],
    "rot": [
      0,
      -56,
      0
    ],
    "radius": 0.24,
    "type": "boost",
    "value": 2
  },
  {
    "pos": [
      -2.68,
      2.49,
      -7.37
    ],
    "rot": [
      0,
      -75,
      0
    ],
    "radius": 0.24,
    "type": "double_dice",
    "value": 0
  },
  {
    "pos": [
      -1.48,
      2.49,
      -7.58
    ],
    "rot": [
      0,
      -83,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      -0.15,
      2.8,
      -7.62
    ],
    "rot": [
      0,
      -89,
      0
    ],
    "radius": 0.28,
    "type": "gate",
    "value": 6
  },
  {
    "pos": [
      1.16,
      3.25,
      -7.72
    ],
    "rot": [
      180,
      -88,
      180
    ],
    "radius": 0.24,
    "type": "normal",
    "value": 0
  },
  {
    "pos": [
      2.34,
      3.25,
      -7.56
    ],
    "rot": [
      180,
      -85,
      180
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      3.5,
      3.25,
      -7.35
    ],
    "rot": [
      180,
      -82,
      180
    ],
    "radius": 0.24,
    "type": "chaos",
    "value": 0
  },
  {
    "pos": [
      4.53,
      3.25,
      -6.71
    ],
    "rot": [
      -178,
      -58,
      -178
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "majority",
    "value": 0
  },
  {
    "pos": [
      5.32,
      3.25,
      -5.8
    ],
    "rot": [
      180,
      -17,
      180
    ],
    "radius": 0.24,
    "type": "retreat",
    "value": -2
  },
  {
    "pos": [
      5.44,
      3.25,
      -4.45
    ],
    "rot": [
      180,
      -3,
      180
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      5.5,
      3.25,
      -3.06
    ],
    "rot": [
      -180,
      11,
      -180
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      5.24,
      3.25,
      -1.62
    ],
    "rot": [
      -180,
      13,
      -180
    ],
    "radius": 0.24,
    "type": "gold_dice",
    "value": 0
  },
  {
    "pos": [
      5.07,
      3.25,
      -0.07
    ],
    "rot": [
      -180,
      5,
      -180
    ],
    "radius": 0.24,
    "type": "normal",
    "value": 0
  },
  {
    "pos": [
      4.39,
      3.25,
      1.28
    ],
    "rot": [
      -180,
      13,
      -180
    ],
    "radius": 0.24,
    "type": "boost",
    "value": 2
  },
  {
    "pos": [
      4.08,
      3.43,
      2.89
    ],
    "rot": [
      158,
      7,
      -173
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      3.66,
      4.19,
      4.2
    ],
    "rot": [
      136,
      59,
      -153
    ],
    "radius": 0.24,
    "type": "chaos",
    "value": 0
  },
  {
    "pos": [
      2.09,
      4.53,
      4.43
    ],
    "rot": [
      99,
      83,
      -101
    ],
    "radius": 0.24,
    "type": "retreat",
    "value": -4
  },
  {
    "pos": [
      0.62,
      5,
      4.43
    ],
    "rot": [
      120,
      85,
      -120
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "majority",
    "value": 0
  },
  {
    "pos": [
      -0.48,
      5.3,
      3.81
    ],
    "rot": [
      3,
      79,
      -4
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      0.07,
      5.31,
      2.92
    ],
    "rot": [
      0,
      59,
      0
    ],
    "radius": 0.24,
    "type": "retreat",
    "value": -3
  },
  {
    "pos": [
      0.78,
      5.31,
      2.1
    ],
    "rot": [
      1,
      83,
      -1
    ],
    "radius": 0.24,
    "type": "double_dice",
    "value": 0
  },
  {
    "pos": [
      1.05,
      5.55,
      0.9
    ],
    "rot": [
      0,
      86,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      1.16,
      5.87,
      -0.33
    ],
    "rot": [
      0,
      83,
      0
    ],
    "radius": 0.28,
    "type": "gate",
    "value": 6
  },
  {
    "pos": [
      0.38,
      5.85,
      -0.44
    ],
    "rot": [
      0,
      88,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      -0.83,
      6.06,
      -0.73
    ],
    "rot": [
      0,
      74,
      0
    ],
    "radius": 0.24,
    "type": "chaos",
    "value": 0
  },
  {
    "pos": [
      -1.7,
      6.06,
      -1.5
    ],
    "rot": [
      0,
      27,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "majority",
    "value": 0
  },
  {
    "pos": [
      -1.74,
      6.06,
      -2.58
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "boost",
    "value": 2
  },
  {
    "pos": [
      -1.74,
      6.06,
      -3.84
    ],
    "rot": [
      0,
      0,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      -1.79,
      6.06,
      -5
    ],
    "rot": [
      -1,
      -26,
      -2
    ],
    "radius": 0.24,
    "type": "double_dice",
    "value": 0
  },
  {
    "pos": [
      -0.93,
      6.06,
      -5.69
    ],
    "rot": [
      0,
      -70,
      0
    ],
    "radius": 0.24,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      0.46,
      6,
      -5.76
    ],
    "rot": [
      0,
      -85,
      0
    ],
    "radius": 0.28,
    "type": "gate",
    "value": 8
  },
  {
    "pos": [
      1.72,
      6.06,
      -5.72
    ],
    "rot": [
      180,
      -87,
      180
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      2.8,
      6.18,
      -5.31
    ],
    "rot": [
      150,
      -63,
      160
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "gold_dice",
    "value": 0
  },
  {
    "pos": [
      3.33,
      6.51,
      -4.31
    ],
    "rot": [
      166,
      -7,
      174
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "minigame",
    "minigameType": "majority",
    "value": 0
  },
  {
    "pos": [
      3.35,
      6.74,
      -3.19
    ],
    "rot": [
      175,
      -3,
      -180
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "retreat",
    "value": -3
  },
  {
    "pos": [
      3.4,
      7.11,
      -1.92
    ],
    "rot": [
      156,
      8,
      -173
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "minigame",
    "minigameType": "what_would",
    "value": 0
  },
  {
    "pos": [
      3.01,
      7.7,
      -0.91
    ],
    "rot": [
      136,
      51,
      -153
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "boost",
    "value": 2
  },
  {
    "pos": [
      1.76,
      8.02,
      -0.56
    ],
    "rot": [
      80,
      77,
      -80
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "chaos",
    "value": 0
  },
  {
    "pos": [
      0.36,
      8.36,
      -0.58
    ],
    "rot": [
      80,
      67,
      -81
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "retreat",
    "value": -4
  },
  {
    "pos": [
      -0.91,
      8.89,
      -0.72
    ],
    "rot": [
      0,
      72,
      0
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "minigame",
    "minigameType": "trivia",
    "value": 0
  },
  {
    "pos": [
      -0.8,
      8.89,
      -1.64
    ],
    "rot": [
      0,
      69,
      0
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "normal",
    "value": 0
  },
  {
    "pos": [
      0.19,
      8.89,
      -1.93
    ],
    "rot": [
      0,
      85,
      0
    ],
    "radius": 0.24,
    "noPath": true,
    "type": "minigame",
    "minigameType": "spicy",
    "value": 0
  },
  {
    "pos": [
      0.93,
      8.85,
      -3.05
    ],
    "rot": [
      0,
      70,
      0
    ],
    "radius": 0.6,
    "noPath": true,
    "type": "summit",
    "value": 0
  }
];

export const BOARD_TILES = RAW_TILES.map((t, i) => ({
  index: i,
  number: i + 1,
  ...t,
}));

export const GATE_INDICES = BOARD_TILES.filter((t) => t.type === 'gate').map((t) => t.index);
export const TOTAL_TILES = BOARD_TILES.length;
