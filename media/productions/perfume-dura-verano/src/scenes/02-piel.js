// 02 · Skin prep. The shape of the white cream drew on Kulmalukko's photo.
// Wrist close-up, cream spreading, then the first measured spray.
(() => {
  'use strict';

  const INK = '#162638';
  const CREAM = '#fff1d4';
  const CORAL = '#ed795e';
  const AQUA = '#71c9be';
  const TINT = '#f7bb90';
  const SHADE = '#c76557';
  const LIGHT = '#fffaf0';
  const FRAME = [91, 460, 867, 731, 35];

  // Dorsal view. Build the silhouette around the wrist, then rotate the whole hand.
  const wrist = new Path2D(`
    M-148 560 C-123 413 -110 289 -91 176
    C-80 111 -61 46 -66 9 C-70 -20 -85 -50 -90 -84
    C-93 -102 -92 -120 -96 -138
    C-106 -163 -117 -187 -122 -209
    C-126 -226 -122 -241 -111 -244 C-99 -248 -91 -238 -87 -224
    L-69 -183 Q-64 -165 -59 -162
    Q-55 -163 -55 -175 L-60 -265
    C-62 -290 -66 -316 -52 -324 C-38 -332 -22 -319 -21 -302
    L-14 -212 Q-14 -192 -9 -190
    Q-5 -189 -4 -210 L-3 -306
    C-4 -329 0 -350 14 -355 C31 -360 45 -344 44 -325
    L40 -234 Q38 -209 43 -207 Q48 -207 51 -222
    L65 -292 C68 -312 80 -325 95 -320 C109 -315 111 -298 107 -280
    L88 -199 C81 -174 78 -148 84 -133
    C96 -137 111 -158 128 -171 C147 -185 165 -190 173 -179
    C181 -167 173 -155 159 -144 C143 -131 135 -112 120 -98
    C106 -80 92 -76 86 -54 C80 -31 70 -17 66 7
    C58 47 68 106 70 174 C77 316 102 444 118 560 Z
  `);
  const sleeve = new Path2D('M-94 165Q-8 193 70 175C78 318 104 448 119 560H-148C-125 417-110 285-94 165Z');
  const nails = new Path2D(`
    M-115 -221Q-116 -237 -107 -237Q-98 -238 -94 -223Q-103 -215 -115 -221Z
    M-52 -296Q-55 -319 -44 -319Q-31 -321 -29 -299Q-38 -290 -52 -296Z
    M6 -324Q6 -348 18 -348Q33 -349 35 -326Q21 -316 6 -324Z
    M74 -289Q78 -313 90 -313Q102 -311 100 -291Q87 -280 74 -289Z
    M144 -168Q154 -180 163 -177Q170 -173 162 -163Q154 -155 144 -168Z
  `);
  const joints = new Path2D(`
    M-109 -199q8-7 17-5 M-49 -270q14-5 23-2 M-48 -266q9-4 18-2
    M7 -293q15-5 27-1 M8 -288q12-3 21-1 M68 -260q12-5 24-2
    M67 -255q12-3 19-2 M127 -139q8-3 17 0
    M-44 -144q7-9 15-9 M-2 -166q10-7 20-5 M39 -166q8-6 16-4
    M-50 10Q-20 25 12 25 M-45 18Q-17 28 15 30
  `);
  const creamShape = new Path2D('M-89 13 C-93 -5 -75 -20 -51 -20 C-29 -23 -18 -37 -13 -52 C-7 -70 2 -74 6 -66 C12 -54 12 -32 31 -26 C49 -25 69 -22 82 -7 C97 12 86 25 61 30 C18 37 -55 33 -78 25 Q-87 23 -89 13 Z');
  const applyingHand = new Path2D(`
    M572 -111 C473 -116 390 -105 322 -96
    C273 -90 239 -93 212 -84 C182 -74 166 -55 150 -47
    C127 -37 115 -36 87 -31 L29 -22 C8 -18 -4 -9 -2 4
    C0 17 12 22 30 20 L85 14 C106 12 126 12 145 7
    C143 28 156 45 171 50 C192 59 214 54 228 47
    C259 65 290 62 317 46 C393 35 476 39 572 46 Z
  `);
  const applyingCreases = new Path2D(`
    M143 7Q152 -4 162 -13
    M153 33Q169 37 179 27L193 10Q199 3 209 2
    M177 49Q198 43 207 25Q217 16 227 16
    M225 47Q242 36 246 30
    M98 -23Q105 -15 105 -7 M104 -24Q111 -16 111 -11
  `);

  const clamp = (value) => Math.max(0, Math.min(1, value));
  function ease(from, to, value) {
    const n = clamp((value - from) / (to - from));
    return n * n * (3 - 2 * n);
  }
  function fill(ctx, shape, color) {
    ctx.fillStyle = color;
    ctx.fill(shape);
  }
  function stroke(ctx, shape, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(shape);
  }
  function oval(ctx, x, y, rx, ry, color, edge, width = 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (color) { ctx.fillStyle = color; ctx.fill(); }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
  }

  function table(ctx, p) {
    const g = ctx.createLinearGradient(105, 495, 838, 1190);
    g.addColorStop(0, '#f7e4b8');
    g.addColorStop(.43, '#e0e3bb');
    g.addColorStop(1, '#9dd5bf');
    ctx.beginPath();
    ctx.roundRect(...FRAME);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();

    const sunX = 756 - 50 * p;
    oval(ctx, sunX, 628, 237, 237, '#fff1d466');
    oval(ctx, sunX, 628, 261, 261, null, '#f9efc9bd', 2.4);
    for (let i = 0; i < 15; i++) {
      const x = 83 + i * 68 + 22 * p;
      const line = new Path2D();
      line.moveTo(x, 463);
      line.quadraticCurveTo(x + 24, 778, x - 183, 1200);
      stroke(ctx, line, i % 4 ? '#2d756623' : '#fff9d098', i % 4 ? 1.5 : 3.3);
    }
    for (let i = 0; i < 48; i++) {
      const x = 113 + (i * 180.13) % 796;
      const y = 491 + (i * 73.73) % 663;
      oval(ctx, x, y, 1 + i % 3, 1 + i % 3, i % 4 ? '#1e493527' : '#fff3da');
    }
  }

  function drawWrist(ctx) {
    ctx.save();
    ctx.translate(475, 892);
    ctx.rotate(.95);
    const skin = ctx.createLinearGradient(-116, -130, 130, 85);
    skin.addColorStop(0, '#ffe0ad');
    skin.addColorStop(.41, TINT);
    skin.addColorStop(1, '#d8715c');
    fill(ctx, wrist, skin);
    ctx.save();
    ctx.clip(wrist);
    stroke(ctx, new Path2D('M-57 389C-44 289-32 173-28 48C-27 -38-46-72-38-118L-34-153'), '#fbe4b398', 16);
    stroke(ctx, new Path2D('M63 347C61 242 50 126 47 58C43 9 54-29 80-55C93-68 108-77 139-105'), '#a94f5158', 37);
    for (let i = 0; i < 22; i++) {
      const y = 11 + i * 15;
      const x = 41 + i * .67 + Math.sin(i * .74) * 7;
      stroke(ctx, new Path2D(`M${x} ${y}q5 5 8 13`), '#91485258', 1.6);
    }
    ctx.restore();
    stroke(ctx, wrist, INK, 4);
    fill(ctx, nails, '#f9c5ac');
    stroke(ctx, nails, '#a8645a', 1.85);
    stroke(ctx, joints, '#ac6255af', 2.2);
    fill(ctx, sleeve, '#588f86');
    stroke(ctx, sleeve, INK, 3.7);
    stroke(ctx, new Path2D('M-95 185Q-13 216 70 199M-98 192Q-14 224 70 207M-98 200Q-13 231 70 214'), '#b7d098', 2.3);
    ctx.restore();
  }

  function applyCream(ctx, p) {
    const appear = ease(.17, .31, p);
    if (appear === 0) return;
    const spread = ease(.49, .65, p);
    const sink = ease(.61, .77, p);
    const x = 526 + 33 * spread, y = 827 - 14 * spread;
    ctx.save();
    ctx.translate(x, y + (1 - appear) * -32);
    ctx.scale(appear * (1 + .78 * spread), appear * (1 - .73 * spread));
    ctx.rotate(-.27);
    ctx.globalAlpha *= 1 - sink;
    oval(ctx, 4, 29, 83, 14, '#a8525267');
    fill(ctx, creamShape, LIGHT);
    stroke(ctx, creamShape, '#d19b7c', 2.8);
    stroke(ctx, new Path2D('M-72 12c36 4 48 -11 56 -24C-3 -34 -2 -42 1 -57 M4 -14C19 -5 37 -6 69 4'), '#e9c39f', 3);
    stroke(ctx, new Path2D('M-67 17Q-25 31 42 20'), '#fff', 3.5);
    ctx.restore();

    const fingerIn = ease(.44, .53, p);
    const fingerOut = ease(.61, .7, p);
    if (fingerIn > 0 && fingerOut < 1) {
      ctx.save();
      ctx.translate(1000 - 487 * fingerIn + 469 * fingerOut, 824 - 19 * fingerOut);
      ctx.rotate(-.19);
      const g = ctx.createLinearGradient(20, -78, 31, 54);
      g.addColorStop(0, '#f6c799');
      g.addColorStop(1, '#d77a66');
      fill(ctx, applyingHand, g);
      stroke(ctx, applyingHand, INK, 3.4);
      const nail = new Path2D('M7 3Q9 -8 24 -11L36 -11Q41 -4 37 7Q19 12 7 3Z');
      fill(ctx, nail, '#f4bba3');
      stroke(ctx, nail, '#a95b50', 1.8);
      stroke(ctx, applyingCreases, '#a95b50', 2.3);
      ctx.restore();
    }
    if (spread > 0 && sink < 1) {
      ctx.save();
      ctx.globalAlpha *= .75 * (1 - sink);
      stroke(ctx, new Path2D('M443 865Q500 833 569 828 M463 879Q517 856 584 840'), '#fff2c0', 4);
      ctx.restore();
    }
  }

  function perfume(ctx, p) {
    const appear = ease(.72, .81, p);
    if (appear <= 0) return;
    const sprayShape = new Path2D('M-50 38Q-56 20 -39 3H38Q51 15 51 37V151Q51 171 32 175H-31Q-51 175 -51 155Z');
    const press = ease(.81, .835, p) - ease(.85, .875, p);
    ctx.save();
    ctx.translate(825 + 130 * (1 - appear), 805 - 86 * appear);
    ctx.rotate(-.56);
    const glass = ctx.createLinearGradient(-45, 40, 55, 70);
    glass.addColorStop(0, '#a4d2b0');
    glass.addColorStop(.57, AQUA);
    glass.addColorStop(1, '#4a968f');
    fill(ctx, sprayShape, glass);
    stroke(ctx, sprayShape, INK, 4.2);
    fill(ctx, new Path2D('M-29 0v-30h58V0Z'), CORAL);
    stroke(ctx, new Path2D('M-29 0v-30h58V0Z'), INK, 3);
    ctx.translate(0, 8 * press);
    fill(ctx, new Path2D('M-32 -28v-29q0 -8 10 -8h42q11 0 11 9v28Z'), CREAM);
    stroke(ctx, new Path2D('M-32 -28v-29q0 -8 10 -8h42q11 0 11 9v28Z'), INK, 3);
    oval(ctx, -24, -47, 4, 4, INK);
    ctx.restore();

    const mist = ease(.829, .97, p);
    if (mist <= 0) return;
    for (let i = 0; i < 45; i++) {
      const travel = mist * (.23 + (i * .61803 % 1) * .77);
      const x = 776 - (211 + i % 4 * 27) * travel;
      const y = 688 - (i % 7 - 3) * travel * 17 + 173 * travel;
      ctx.globalAlpha = .3 + .65 * travel;
      oval(ctx, x, y, 2 + i % 4, 2 + i % 4, i % 3 ? LIGHT : CORAL);
    }
    ctx.globalAlpha = 1;

    const end = ease(.94, 1, p);
    if (end > 0) {
      ctx.save();
      ctx.globalAlpha = .56 * end;
      for (let i = 0; i < 9; i++) {
        const x = 689 + (i % 5) * 34 + 33 * end;
        const y = 780 + i * 14 - 51 * end;
        oval(ctx, x, y, 2 + i % 4, 2 + i % 4, CREAM, INK, .8);
      }
      ctx.restore();
    }
  }

  FILM.scene({id: 'piel', draw(ctx, t, info) {
    const p = clamp(t / info.dur);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    table(ctx, p);
    const zoom = 1 + .19 * ease(.1, .46, p) - .14 * ease(.68, .95, p);
    ctx.translate(533, 833);
    ctx.scale(zoom, zoom);
    ctx.translate(-533, -833);
    drawWrist(ctx);
    applyCream(ctx, p);
    perfume(ctx, p);
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(...FRAME);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.7;
    ctx.stroke();
  }});
})();
