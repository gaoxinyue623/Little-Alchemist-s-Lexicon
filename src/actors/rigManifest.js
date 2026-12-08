/**
 * 自动生成的小法师 2D 部件关节骨骼清单（图1小男孩 & 图2默认小女孩）
 */
(function () {
  const RIG_MANIFEST = {
  "girl": {
    "id": "girl",
    "canvasW": 183,
    "canvasH": 290,
    "footY": 286,
    "muzzle": {
      "x": 18,
      "y": 128
    },
    "eyes": {
      "left": {
        "x": 83,
        "y": 90,
        "rx": 6.5,
        "ry": 7.5
      },
      "right": {
        "x": 117,
        "y": 89,
        "rx": 6.2,
        "ry": 7.2
      },
      "skin": "#F8D6B9",
      "lash": "#4A2E1E"
    },
    "parts": {
      "bootL": {
        "file": "assets/rigs/parts/girl_boot_l.png",
        "x": 67,
        "y": 255,
        "w": 34,
        "h": 33,
        "pivotX": 17,
        "pivotY": 6,
        "anchorX": 84,
        "anchorY": 261
      },
      "bootR": {
        "file": "assets/rigs/parts/girl_boot_r.png",
        "x": 110,
        "y": 255,
        "w": 26,
        "h": 33,
        "pivotX": 13,
        "pivotY": 6,
        "anchorX": 123,
        "anchorY": 261
      },
      "wave": {
        "file": "assets/rigs/parts/girl_wave.png",
        "x": 133,
        "y": 95,
        "w": 44,
        "h": 58,
        "pivotX": 3,
        "pivotY": 43,
        "anchorX": 136,
        "anchorY": 138
      },
      "body": {
        "file": "assets/rigs/parts/girl_body.png",
        "x": 5,
        "y": 2,
        "w": 176,
        "h": 284,
        "pivotX": 90,
        "pivotY": 256,
        "anchorX": 95,
        "anchorY": 258
      },
      "charm": {
        "file": "assets/rigs/parts/girl_charm.png",
        "x": 7,
        "y": 41,
        "w": 27,
        "h": 33,
        "pivotX": 11,
        "pivotY": 1,
        "anchorX": 18,
        "anchorY": 42
      },
      "staff": {
        "file": "assets/rigs/parts/girl_staff.png",
        "x": 2,
        "y": 108,
        "w": 62,
        "h": 171,
        "pivotX": 49,
        "pivotY": 65,
        "anchorX": 51,
        "anchorY": 173
      }
    }
  },
  "boy": {
    "id": "boy",
    "canvasW": 182,
    "canvasH": 290,
    "footY": 285,
    "muzzle": {
      "x": 28,
      "y": 92
    },
    "eyes": {
      "left": {
        "x": 75,
        "y": 76,
        "rx": 6.2,
        "ry": 7.4
      },
      "right": {
        "x": 108,
        "y": 83,
        "rx": 6,
        "ry": 7.2
      },
      "skin": "#F7D3AE",
      "lash": "#472C1C"
    },
    "parts": {
      "bootL": {
        "file": "assets/rigs/parts/boy_boot_l.png",
        "x": 66,
        "y": 227,
        "w": 29,
        "h": 54,
        "pivotX": 17,
        "pivotY": 6,
        "anchorX": 83,
        "anchorY": 233
      },
      "bootR": {
        "file": "assets/rigs/parts/boy_boot_r.png",
        "x": 105,
        "y": 227,
        "w": 41,
        "h": 62,
        "pivotX": 16,
        "pivotY": 6,
        "anchorX": 121,
        "anchorY": 233
      },
      "body": {
        "file": "assets/rigs/parts/boy_body.png",
        "x": 30,
        "y": 1,
        "w": 151,
        "h": 280,
        "pivotX": 66,
        "pivotY": 231,
        "anchorX": 96,
        "anchorY": 232
      },
      "charm": {
        "file": "assets/rigs/parts/boy_charm.png",
        "x": 141,
        "y": 37,
        "w": 18,
        "h": 30,
        "pivotX": 12,
        "pivotY": 2,
        "anchorX": 153,
        "anchorY": 39
      },
      "staff": {
        "file": "assets/rigs/parts/boy_staff.png",
        "x": 1,
        "y": 54,
        "w": 64,
        "h": 222,
        "pivotX": 48,
        "pivotY": 96,
        "anchorX": 49,
        "anchorY": 150
      }
    }
  }
};
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.rigManifest = RIG_MANIFEST;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RIG_MANIFEST;
  }
})();
