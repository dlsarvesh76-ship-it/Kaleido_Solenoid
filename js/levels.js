/**
 * 15 Progressively Challenging Levels for Kaleido Solenoid.
 * Coordinates are normalized relative to the rose window radius (R = 1.0),
 * with angles in degrees (0 = East, 90 = South, -90 = North, 180 = West).
 */
(function (global) {
  'use strict';

  global.KALEIDO_LEVELS = [
    // LEVEL 1 – First Light
    {
      id: 1,
      tier: 'Tutorial',
      name: 'First Light',
      subtitle: 'Tutorial: Aim & Pulse',
      hint: 'Click the cyan shard or use ◀/▶ to aim at Target 1, then press SPACE to fire!',
      timeLimit: 120,
      maxEnergy: 100,
      pulseCost: 5,
      errorPenalty: 10,
      lives: 4,
      tideMode: 'CALM',
      tideStrength: 0,
      tideInterval: 0,
      symmetryAxes: 4,
      axesRotateSpeed: 0,
      palette: ['#00e5ff', '#3b82f6', '#a855f7'],
      shards: [
        { id: 's1', r: 0.35, angle: 180, aimAngle: -30, movable: true, rotatable: true, color: '#00e5ff' }
      ],
      targets: [
        { order: 1, r: 0.78, angle: 0 }
      ],
      barriers: []
    },

    // LEVEL 2 – Twin Shards
    {
      id: 2,
      tier: 'Tutorial',
      name: 'Twin Shards',
      subtitle: 'Sequential Activation',
      hint: 'Activate Target 1 first, then select the second shard (or aim) to hit Target 2!',
      timeLimit: 105,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 12,
      lives: 4,
      tideMode: 'CALM',
      tideStrength: 0,
      tideInterval: 0,
      symmetryAxes: 6,
      axesRotateSpeed: 0,
      palette: ['#38bdf8', '#818cf8', '#f472b6'],
      shards: [
        { id: 's1', r: 0.34, angle: -135, aimAngle: -90, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.34, angle: 45, aimAngle: 120, movable: true, rotatable: true, color: '#fbbf24' }
      ],
      targets: [
        { order: 1, r: 0.80, angle: -45 },
        { order: 2, r: 0.80, angle: 135 }
      ],
      barriers: []
    },

    // LEVEL 3 – Symmetry Challenge
    {
      id: 3,
      tier: 'Tutorial',
      name: 'Symmetry Challenge',
      subtitle: 'Tri-Axis Alignment',
      hint: 'Align your shards along the glowing symmetry axes to strike Targets 1 → 2 → 3.',
      timeLimit: 95,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 14,
      lives: 3,
      tideMode: 'CALM',
      tideStrength: 0,
      tideInterval: 0,
      symmetryAxes: 6,
      axesRotateSpeed: 0,
      palette: ['#a855f7', '#00e5ff', '#fbbf24'],
      shards: [
        { id: 's1', r: 0.32, angle: -90, aimAngle: 0, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.32, angle: 30, aimAngle: 90, movable: true, rotatable: true, color: '#a855f7' },
        { id: 's3', r: 0.32, angle: 150, aimAngle: -150, movable: true, rotatable: true, color: '#fbbf24' }
      ],
      targets: [
        { order: 1, r: 0.82, angle: -30 },
        { order: 2, r: 0.82, angle: 90 },
        { order: 3, r: 0.82, angle: -150 }
      ],
      barriers: [
        { type: 'arc', r: 0.56, startAngle: 15, endAngle: 60 },
        { type: 'arc', r: 0.56, startAngle: -135, endAngle: -90 }
      ]
    },

    // LEVEL 4 – Ebb Current
    {
      id: 4,
      tier: 'Tide',
      name: 'Ebb Current',
      subtitle: 'Clockwise Tide Drift',
      hint: 'EBB Tide curves pulses clockwise! Aim slightly counter-clockwise of each target.',
      timeLimit: 95,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 14,
      lives: 3,
      tideMode: 'EBB',
      tideStrength: 0.52,
      tideInterval: 0,
      symmetryAxes: 8,
      axesRotateSpeed: 0,
      palette: ['#0ea5e9', '#06b6d4', '#3b82f6'],
      shards: [
        { id: 's1', r: 0.32, angle: 180, aimAngle: -20, movable: true, rotatable: true, color: '#38bdf8' },
        { id: 's2', r: 0.32, angle: 0, aimAngle: 160, movable: true, rotatable: true, color: '#00e5ff' }
      ],
      targets: [
        { order: 1, r: 0.80, angle: -20 },
        { order: 2, r: 0.80, angle: 100 },
        { order: 3, r: 0.80, angle: -140 }
      ],
      barriers: []
    },

    // LEVEL 5 – Flood Current
    {
      id: 5,
      tier: 'Tide',
      name: 'Flood Current',
      subtitle: 'Counter-Clockwise Drift',
      hint: 'FLOOD Tide reverses the drift counter-clockwise! Compensate clockwise.',
      timeLimit: 90,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 14,
      lives: 3,
      tideMode: 'FLOOD',
      tideStrength: 0.58,
      tideInterval: 0,
      symmetryAxes: 8,
      axesRotateSpeed: 0,
      palette: ['#ec4899', '#a855f7', '#6366f1'],
      shards: [
        { id: 's1', r: 0.35, angle: -90, aimAngle: 60, movable: true, rotatable: true, color: '#f472b6' },
        { id: 's2', r: 0.35, angle: 90, aimAngle: -120, movable: true, rotatable: true, color: '#a855f7' }
      ],
      targets: [
        { order: 1, r: 0.80, angle: 20 },
        { order: 2, r: 0.80, angle: -100 },
        { order: 3, r: 0.80, angle: 150 }
      ],
      barriers: [
        { type: 'arc', r: 0.58, startAngle: -45, endAngle: -5 }
      ]
    },

    // LEVEL 6 – Double Lock
    {
      id: 6,
      tier: 'Tide',
      name: 'Double Lock',
      subtitle: 'Two Sequential Groups',
      hint: 'Unlock Group A (1, 2) then Group B (3, 4) before time runs out!',
      timeLimit: 85,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 15,
      lives: 3,
      tideMode: 'EBB',
      tideStrength: 0.45,
      tideInterval: 0,
      symmetryAxes: 8,
      axesRotateSpeed: 0,
      palette: ['#fbbf24', '#3b82f6', '#ec4899'],
      shards: [
        { id: 's1', r: 0.34, angle: -150, aimAngle: -40, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.34, angle: 30, aimAngle: 120, movable: true, rotatable: true, color: '#fbbf24' }
      ],
      targets: [
        { order: 1, r: 0.78, angle: -65, group: 'A' },
        { order: 2, r: 0.78, angle: -15, group: 'A' },
        { order: 3, r: 0.78, angle: 115, group: 'B' },
        { order: 4, r: 0.78, angle: 165, group: 'B' }
      ],
      barriers: [
        { type: 'radial', angle: 55, rMin: 0.48, rMax: 0.92 },
        { type: 'radial', angle: -125, rMin: 0.48, rMax: 0.92 }
      ]
    },

    // LEVEL 7 – Split Lanes
    {
      id: 7,
      tier: 'Symmetry',
      name: 'Split Lanes',
      subtitle: 'Inner & Outer Conduit Lanes',
      hint: 'Use ▲/▼ or drag shards across the Inner & Outer lanes to bypass the divider ring!',
      timeLimit: 90,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 15,
      lives: 3,
      tideMode: 'CALM',
      tideStrength: 0,
      tideInterval: 0,
      symmetryAxes: 8,
      axesRotateSpeed: 0,
      palette: ['#00e5ff', '#10b981', '#a855f7'],
      shards: [
        { id: 's1', r: 0.32, angle: 180, aimAngle: 0, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.68, angle: 90, aimAngle: -45, movable: true, rotatable: true, color: '#10b981' }
      ],
      targets: [
        { order: 1, r: 0.44, angle: 0, lane: 'inner' },
        { order: 2, r: 0.82, angle: -60, lane: 'outer' },
        { order: 3, r: 0.44, angle: 120, lane: 'inner' },
        { order: 4, r: 0.82, angle: 160, lane: 'outer' }
      ],
      barriers: [
        { type: 'arc', r: 0.56, startAngle: -160, endAngle: -10 },
        { type: 'arc', r: 0.56, startAngle: 20, endAngle: 170 }
      ]
    },

    // LEVEL 8 – Rotating Symmetry
    {
      id: 8,
      tier: 'Symmetry',
      name: 'Rotating Symmetry',
      subtitle: 'Dynamic Rose Orbit',
      hint: 'Targets and symmetry axes rotate! Time your shard alignment with the moving targets.',
      timeLimit: 90,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 15,
      lives: 3,
      tideMode: 'EBB',
      tideStrength: 0.38,
      tideInterval: 0,
      symmetryAxes: 6,
      axesRotateSpeed: 12,
      palette: ['#a855f7', '#fbbf24', '#00e5ff'],
      shards: [
        { id: 's1', r: 0.32, angle: -90, aimAngle: 20, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.32, angle: 90, aimAngle: -160, movable: true, rotatable: true, color: '#fbbf24' }
      ],
      targets: [
        { order: 1, r: 0.78, angle: -30, orbitSpeed: 12 },
        { order: 2, r: 0.78, angle: 90, orbitSpeed: 12 },
        { order: 3, r: 0.78, angle: -150, orbitSpeed: 12 }
      ],
      barriers: []
    },

    // LEVEL 9 – Energy Management
    {
      id: 9,
      tier: 'Symmetry',
      name: 'Energy Management',
      subtitle: 'Limited Solenoid Reserve',
      hint: 'Only 65 Energy! Each pulse costs 15 and misses cost 15. Aim carefully before firing!',
      timeLimit: 95,
      maxEnergy: 65,
      pulseCost: 15,
      errorPenalty: 15,
      lives: 3,
      tideMode: 'FLOOD',
      tideStrength: 0.48,
      tideInterval: 0,
      symmetryAxes: 10,
      axesRotateSpeed: 0,
      palette: ['#fbbf24', '#f97316', '#3b82f6'],
      shards: [
        { id: 's1', r: 0.35, angle: 180, aimAngle: -45, movable: true, rotatable: true, color: '#fbbf24' },
        { id: 's2', r: 0.35, angle: 0, aimAngle: 135, movable: true, rotatable: true, color: '#00e5ff' }
      ],
      targets: [
        { order: 1, r: 0.80, angle: -40 },
        { order: 2, r: 0.80, angle: 80 },
        { order: 3, r: 0.80, angle: -160 }
      ],
      barriers: [
        { type: 'arc', r: 0.56, startAngle: 15, endAngle: 55 }
      ]
    },

    // LEVEL 10 – Rapid Pulse
    {
      id: 10,
      tier: 'Rapid',
      name: 'Rapid Pulse',
      subtitle: 'Fast Tide Reversals',
      hint: 'Tide flips every 7 seconds! Watch the tide bar and fire rapid rhythmic pulses.',
      timeLimit: 70,
      maxEnergy: 100,
      pulseCost: 7,
      errorPenalty: 14,
      lives: 3,
      tideMode: 'ALTERNATING',
      tideStrength: 0.55,
      tideInterval: 7,
      symmetryAxes: 8,
      axesRotateSpeed: 0,
      palette: ['#ec4899', '#00e5ff', '#fbbf24'],
      shards: [
        { id: 's1', r: 0.32, angle: -120, aimAngle: 0, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.32, angle: 60, aimAngle: 180, movable: true, rotatable: true, color: '#ec4899' }
      ],
      targets: [
        { order: 1, r: 0.78, angle: -10 },
        { order: 2, r: 0.78, angle: 80 },
        { order: 3, r: 0.78, angle: 170 },
        { order: 4, r: 0.78, angle: -100 }
      ],
      barriers: []
    },

    // LEVEL 11 – Mirror Maze
    {
      id: 11,
      tier: 'Rapid',
      name: 'Mirror Maze',
      subtitle: 'Prism Bounce Routing',
      hint: 'Bounce pulses off the golden Mirror Shard to reach targets shielded behind barriers!',
      timeLimit: 95,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 12,
      lives: 3,
      tideMode: 'CALM',
      tideStrength: 0,
      tideInterval: 0,
      symmetryAxes: 8,
      axesRotateSpeed: 0,
      palette: ['#00e5ff', '#fbbf24', '#a855f7'],
      shards: [
        { id: 's1', r: 0.30, angle: 180, aimAngle: 0, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.65, angle: 0, aimAngle: -90, movable: true, rotatable: true, color: '#fbbf24', isMirror: true }
      ],
      targets: [
        { order: 1, r: 0.78, angle: -55 },
        { order: 2, r: 0.78, angle: 55 },
        { order: 3, r: 0.78, angle: 180 }
      ],
      barriers: [
        { type: 'arc', r: 0.52, startAngle: -85, endAngle: -25 },
        { type: 'arc', r: 0.52, startAngle: 25, endAngle: 85 },
        { type: 'radial', angle: 150, rMin: 0.45, rMax: 0.90 }
      ]
    },

    // LEVEL 12 – Dual Tide
    {
      id: 12,
      tier: 'Rapid',
      name: 'Dual Tide',
      subtitle: 'Split Lanes + Alternating Tides',
      hint: 'Synchronize Inner & Outer lanes while Ebb & Flood alternate every 6 seconds!',
      timeLimit: 85,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 15,
      lives: 3,
      tideMode: 'ALTERNATING',
      tideStrength: 0.55,
      tideInterval: 6,
      symmetryAxes: 12,
      axesRotateSpeed: 0,
      palette: ['#38bdf8', '#f472b6', '#fbbf24'],
      shards: [
        { id: 's1', r: 0.30, angle: -90, aimAngle: 15, movable: true, rotatable: true, color: '#38bdf8' },
        { id: 's2', r: 0.70, angle: 90, aimAngle: -135, movable: true, rotatable: true, color: '#f472b6' }
      ],
      targets: [
        { order: 1, r: 0.44, angle: 35, lane: 'inner' },
        { order: 2, r: 0.84, angle: -40, lane: 'outer' },
        { order: 3, r: 0.44, angle: -145, lane: 'inner' },
        { order: 4, r: 0.84, angle: 140, lane: 'outer' }
      ],
      barriers: [
        { type: 'arc', r: 0.58, startAngle: -170, endAngle: -15 },
        { type: 'arc', r: 0.58, startAngle: 15, endAngle: 170 }
      ]
    },

    // LEVEL 13 – Shattered Rose
    {
      id: 13,
      tier: 'Mastery',
      name: 'Shattered Rose',
      subtitle: 'Reposition & Dodge Obstacles',
      hint: 'Drag the misaligned shards into clear lanes and avoid the orbiting dark-matter blocks!',
      timeLimit: 85,
      maxEnergy: 100,
      pulseCost: 8,
      errorPenalty: 16,
      lives: 3,
      tideMode: 'EBB',
      tideStrength: 0.50,
      tideInterval: 0,
      symmetryAxes: 10,
      axesRotateSpeed: 0,
      palette: ['#f97316', '#ec4899', '#00e5ff'],
      shards: [
        { id: 's1', r: 0.82, angle: -165, aimAngle: 45, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.82, angle: 15, aimAngle: -135, movable: true, rotatable: true, color: '#fbbf24' },
        { id: 's3', r: 0.28, angle: 90, aimAngle: 0, movable: true, rotatable: true, color: '#ec4899' }
      ],
      targets: [
        { order: 1, r: 0.78, angle: -45 },
        { order: 2, r: 0.78, angle: 65 },
        { order: 3, r: 0.78, angle: -135 },
        { order: 4, r: 0.45, angle: 180 }
      ],
      barriers: [
        { type: 'moving_block', r: 0.56, angle: 0, orbitSpeed: 42, size: 0.065 },
        { type: 'moving_block', r: 0.56, angle: 180, orbitSpeed: 42, size: 0.065 }
      ]
    },

    // LEVEL 14 – Solenoid Overload
    {
      id: 14,
      tier: 'Mastery',
      name: 'Solenoid Overload',
      subtitle: 'High-Precision Sequence',
      hint: 'Rapid tide flips, limited energy (80), and moving obstacles. Stay sharp!',
      timeLimit: 75,
      maxEnergy: 80,
      pulseCost: 10,
      errorPenalty: 16,
      lives: 3,
      tideMode: 'ALTERNATING',
      tideStrength: 0.62,
      tideInterval: 5,
      symmetryAxes: 12,
      axesRotateSpeed: 0,
      palette: ['#ef4444', '#a855f7', '#00e5ff'],
      shards: [
        { id: 's1', r: 0.30, angle: 180, aimAngle: -30, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.30, angle: 0, aimAngle: 150, movable: true, rotatable: true, color: '#a855f7' },
        { id: 's3', r: 0.68, angle: -90, aimAngle: 45, movable: true, rotatable: true, color: '#fbbf24' }
      ],
      targets: [
        { order: 1, r: 0.80, angle: -70 },
        { order: 2, r: 0.80, angle: 15 },
        { order: 3, r: 0.80, angle: 105 },
        { order: 4, r: 0.80, angle: -165 }
      ],
      barriers: [
        { type: 'arc', r: 0.52, startAngle: -35, endAngle: 10 },
        { type: 'moving_block', r: 0.58, angle: 90, orbitSpeed: -50, size: 0.06 }
      ]
    },

    // LEVEL 15 – Kaleido Master (Final Boss Puzzle)
    {
      id: 15,
      tier: 'Mastery',
      name: 'Kaleido Master',
      subtitle: 'Final Rose-Window Mastery',
      hint: 'Master all mechanics: rotating targets, split lanes, alternating tides & 5 sequential locks!',
      timeLimit: 95,
      maxEnergy: 95,
      pulseCost: 10,
      errorPenalty: 15,
      lives: 3,
      tideMode: 'ALTERNATING',
      tideStrength: 0.58,
      tideInterval: 5.5,
      symmetryAxes: 12,
      axesRotateSpeed: 10,
      palette: ['#fbbf24', '#00e5ff', '#ec4899', '#a855f7'],
      shards: [
        { id: 's1', r: 0.30, angle: -90, aimAngle: 0, movable: true, rotatable: true, color: '#00e5ff' },
        { id: 's2', r: 0.30, angle: 30, aimAngle: 120, movable: true, rotatable: true, color: '#ec4899' },
        { id: 's3', r: 0.70, angle: 150, aimAngle: -45, movable: true, rotatable: true, color: '#fbbf24', isMirror: true }
      ],
      targets: [
        { order: 1, r: 0.44, angle: -20, orbitSpeed: 10 },
        { order: 2, r: 0.82, angle: 50, orbitSpeed: 10 },
        { order: 3, r: 0.44, angle: 125, orbitSpeed: 10 },
        { order: 4, r: 0.82, angle: -155, orbitSpeed: 10 },
        { order: 5, r: 0.82, angle: -85, orbitSpeed: 10 }
      ],
      barriers: [
        { type: 'arc', r: 0.57, startAngle: 10, endAngle: 95 },
        { type: 'arc', r: 0.57, startAngle: -175, endAngle: -90 },
        { type: 'moving_block', r: 0.57, angle: -40, orbitSpeed: -45, size: 0.055 }
      ]
    }
  ];
})(window);
