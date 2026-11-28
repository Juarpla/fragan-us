// 03 · La prueba en la tela. Reference: White coutil.jpg, Kendra Librarian (CC0).
// Hanging frame → inside hem → enlarged herringbone → stitched handoff.
(() => {
  'use strict';

  const ink = '#162638';
  const cream = '#fff1d4';
  const aqua = '#71c9be';
  const coral = '#ed795e';
  const frame = new Path2D();
  frame.roundRect(83, 428, 864, 775, 42);
  const shirt = new Path2D('M415 599Q456 576 478 576Q540 628 602 576Q625 576 665 599L810 685Q826 697 814 721L760 807Q751 821 735 812L679 786L686 1012Q691 1075 654 1116Q609 1164 430 1122Q407 1116 399 1110L402 786L345 814Q331 822 321 808L266 720Q254 700 271 686Z');
  const collar = new Path2D('M471 580 Q487 658 540 655Q593 655 609 580Q578 599 540 599Q502 599 471 580Z');
  const flap = new Path2D('M396 1093Q469 1091 526 1049Q633 1087 685 1020Q683 1080 650 1118Q600 1159 439 1122Z');
  const hanger = new Path2D('M542 529L692 603Q713 614 686 625H396Q366 624 388 607L520 533Q539 525 539 510Q539 493 557 489Q572 484 570 468Q567 447 546 446Q526 445 518 462');
  const ease = v => {
    const p = Math.max(0, Math.min(v, 1));
    return p * p * (3 - 2 * p);
  };
  const ramp = (t, start, end) => ease((t - start) / (end - start));

  function fill(ctx, shape, color) {
    ctx.fillStyle = color;
    ctx.fill(shape);
  }
  function stroke(ctx, shape, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(shape);
  }
  function circle(ctx, x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function line(ctx, geometry, color, width) {
    stroke(ctx, new Path2D(geometry), color, width);
  }
  const weave = (() => {
    const paths = [new Path2D(), new Path2D(), new Path2D()];
    for (let y = -420; y <= 1500; y += 13) {
      for (let x = -32; x < 1030; x += 64) {
        const row = Math.round((y + 420) / 13);
        const strand = paths[row % 3];
        const offset = (x % 3) * 0.25;
        strand.moveTo(x, y + offset);
        strand.lineTo(x + 34, y + 31 + offset);
        strand.lineTo(x + 64, y + offset);
      }
    }
    return paths;
  })();
  const seam = new Path2D('M-80 1004L1110 649');

  function showShirt(ctx, progress) {
    ctx.save();
    const close = ramp(progress, 0.29, 0.63);
    const scale = 1 + 2.15 * close;
    const sway = Math.sin(progress * 16) * (1 - close);
    ctx.translate(540 - 110 * close, 787 - 913 * close);
    ctx.scale(scale, scale);
    ctx.rotate(sway * 0.07);
    ctx.translate(-540, -787);
    stroke(ctx, hanger, '#755345', 10);
    stroke(ctx, hanger, '#dd9b76', 3.5);

    const linen = ctx.createLinearGradient(296, 697, 753, 1049);
    linen.addColorStop(0, '#fffae9');
    linen.addColorStop(0.38, '#f6dcaa');
    linen.addColorStop(0.72, '#fff5d7');
    linen.addColorStop(1, '#d9b98e');
    fill(ctx, shirt, linen);
    stroke(ctx, shirt, ink, 6);
    ctx.save();
    ctx.clip(shirt);
    for (let x = 258; x <= 825; x += 14) {
      line(ctx, `M${x} 573 Q${x + 67} 809 ${x + 21} 1127`, '#b27c483f', 1.2);
    }
    line(ctx, 'M348 792L291 703 M730 790L787 704 M428 817Q441 951 420 1083 M663 806Q635 932 665 1034', '#997655', 3);
    line(ctx, 'M413 1028Q457 1004 481 952 M421 1053Q467 1047 500 1007 M644 984Q613 948 620 912', '#b6956c', 2.6);
    ctx.restore();

    fill(ctx, collar, '#c9ad81');
    stroke(ctx, collar, ink, 4);
    line(ctx, 'M474 588Q489 648 541 650Q591 650 607 589', '#fff6db', 2.7);

    fill(ctx, flap, '#a0d9cb');
    stroke(ctx, flap, ink, 4);
    ctx.save();
    ctx.setLineDash([8, 8]);
    line(ctx, 'M416 1102Q487 1107 529 1065Q627 1096 676 1049', '#436c65', 2.8);
    ctx.restore();
    const select = ramp(progress, 0.21, 0.38);
    if (select > 0) {
      ctx.save();
      ctx.globalAlpha *= select * (1 - ramp(progress, 0.50, 0.64));
      circle(ctx, 560, 1087, 28, '#fff4d6b9');
      line(ctx, 'M545 1087h30 M560 1072v30', '#a14d43', 2.8);
      ctx.restore();
    }
    ctx.restore();
  }
  function spray(ctx, progress) {
    const appear = ramp(progress, 0.44, 0.51) * (1 - ramp(progress, 0.66, 0.73));
    if (appear === 0) return;
    ctx.save();
    ctx.globalAlpha *= appear;
    ctx.translate(172 - 42 * (1 - appear), 830);
    ctx.rotate(-0.16);
    const bottle = new Path2D('M-50 87v-172q0-27 29-27H28q29 0 29 27V87q0 29-29 29h-49q-29 0-29-29Z');
    const head = new Path2D('M-17 -112v-34h39q13 0 13 13v21Z');
    fill(ctx, bottle, coral);
    stroke(ctx, bottle, ink, 5);
    fill(ctx, head, ink);
    line(ctx, 'M-34 78v-155Q-34-94-17-95 M-25 97h48', '#ffdb9c', 6);
    circle(ctx, 32, -130, 5, cream);
    ctx.restore();

    const flight = ramp(progress, 0.49, 0.63);
    for (let i = 0; i < 35; i++) {
      const travel = Math.min(1, flight * 1.7 - (i % 7) * 0.08);
      if (travel <= 0) continue;
      const spread = (i % 13) - 6;
      const x = 184 + 354 * travel + ((i * 23) % 67 - 33) * travel;
      const y = 698 + (119 + spread * 10) * travel;
      ctx.save();
      ctx.globalAlpha *= appear * (0.98 - 0.40 * travel);
      circle(ctx, x, y, 2.3 + i % 4, i % 4 === 0 ? '#ffb286' : '#fffcef');
      ctx.restore();
    }
  }
  function showMacro(ctx, progress) {
    const visible = ramp(progress, 0.61, 0.70);
    if (visible === 0) return;
    const finish = ramp(progress, 0.85, 1);
    ctx.save();
    ctx.globalAlpha *= visible;
    const macroGround = ctx.createLinearGradient(140, 495, 790, 1175);
    macroGround.addColorStop(0, '#f6dfa7');
    macroGround.addColorStop(0.45, '#fdf0cf');
    macroGround.addColorStop(1, '#8dcbb8');
    fill(ctx, frame, macroGround);
    ctx.save();
    ctx.translate(525, 855);
    ctx.rotate(-0.20 * (1 - finish));
    ctx.scale(1.12 - 0.12 * finish, 1.12 - 0.12 * finish);
    ctx.translate(-525, -855);
    stroke(ctx, weave[0], '#fff9e7', 7);
    stroke(ctx, weave[1], '#b19f8477', 4.5);
    stroke(ctx, weave[2], '#fefcda', 6);
    stroke(ctx, seam, '#41716d39', 35);
    stroke(ctx, seam, '#1b4d52', 8);
    ctx.setLineDash([11, 13]);
    stroke(ctx, seam, '#ffe7aa', 5.5);
    ctx.setLineDash([]);
    ctx.restore();

    const settle = ramp(progress, 0.66, 0.81);
    const count = 7;
    for (let i = 0; i < count; i++) {
      const x = 392 + i * 45;
      const y = 830 - ((i * 47) % 104) - (1 - settle) * 60;
      const radius = (6 + (i * 13) % 15) * (0.3 + 0.7 * settle);
      ctx.save();
      ctx.globalAlpha *= settle * (1 - finish * 0.82);
      circle(ctx, x + 5, y + 5, radius + 2, '#38787644');
      circle(ctx, x, y, radius, '#7acebe');
      circle(ctx, x - radius * 0.29, y - radius * 0.34, radius * 0.39, '#fff9e3');
      ctx.restore();
    }
    ctx.restore();
  }

  FILM.scene({
    id: 'ropa',
    draw(ctx, localTime, info) {
      const progress = Math.max(0, Math.min(1, localTime / info.dur));
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.clip(frame);
      const light = ctx.createLinearGradient(100, 477, 910, 1115);
      light.addColorStop(0, '#cbe4c5');
      light.addColorStop(0.54, '#7ec8bd');
      light.addColorStop(1, '#4f8e93');
      fill(ctx, frame, light);
      fill(ctx, new Path2D('M90 506L937 614V661L90 547Z M90 601L937 754V795L90 651Z M90 708L937 867V898L90 744Z'), '#fff1d429');
      stroke(ctx, new Path2D('M86 472H947 M86 1167H947'), '#fff1d450', 2);
      showShirt(ctx, progress);
      spray(ctx, progress);
      showMacro(ctx, progress);
      ctx.restore();
      stroke(ctx, frame, ink, 4);
    },
  });
})();
