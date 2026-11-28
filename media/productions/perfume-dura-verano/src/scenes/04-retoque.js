// 04 · Retoque · T 27–36 s
// Diagonal seam, lined pocket, refillable atomizer, coastal sunset, single spray.
(() => {
  'use strict';

  const INK = '#162638';
  const CREAM = '#fff1d4';
  const CORAL = '#ed795e';
  const GOLD = '#ffd181';
  const PLUM = '#492c50';
  const FRAME = new Path2D();
  FRAME.roundRect(83, 428, 864, 775, 42);

  const seam = x => 825 - (x - 520) * (250 / 840);
  const clamp = n => Math.max(0, Math.min(1, n));
  const lerp = (a, b, x) => a + (b - a) * x;
  function ease(a, b, t) {
    const p = clamp((t - a) / (b - a));
    return p * p * (3 - 2 * p);
  }
  function draw(ctx, data, fill, stroke, width = 2) {
    const p = typeof data === 'string' ? new Path2D(data) : data;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(p);
    }
  }
  function oval(ctx, x, y, rx, ry, fill, stroke, width = 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function round(ctx, x, y, w, h, r, fill, stroke, width = 2) {
    const box = new Path2D();
    box.roundRect(x, y, w, h, r);
    draw(ctx, box, fill, stroke, width);
  }
  function glint(ctx, x, y, r, fill) {
    draw(ctx, `M${x-r} ${y}Q${x-2} ${y-2} ${x} ${y-r}Q${x+2} ${y-2} ${x+r} ${y}Q${x+2} ${y+2} ${x} ${y+r}Q${x-2} ${y+2} ${x-r} ${y}Z`, fill);
  }

  const FABRIC_THREADS = new Path2D();
  const SHORE_MARKS = new Path2D();
  for (let i = 0; i < 390; i++) {
    const x = 91 + i * 17.731 % 925;
    const y = 404 + i * 91.519 % 820;
    const r = 1 + i % 5;
    FABRIC_THREADS.moveTo(x, y);
    FABRIC_THREADS.lineTo(x + r * 3, y - r);
  }
  for (let i = 0; i < 49; i++) {
    const x = 109 + i * 41.35 % 318;
    const y = 813 + i * 61.39 % 392;
    SHORE_MARKS.moveTo(x, y);
    SHORE_MARKS.quadraticCurveTo(x + 14, y + 6, x + 19 + i % 12, y + 30);
  }

  function zipperLine(ctx, y0, y1, color, width, dash) {
    ctx.setLineDash(dash);
    draw(ctx, `M85 ${y0}L987 ${y1}`, null, color, width);
    ctx.setLineDash([]);
  }

  function pocket(ctx, t) {
    const open = ease(.38, 2.70, t);
    const material = ctx.createLinearGradient(310, 433, 570, 1190);
    material.addColorStop(0, '#b4d2c7');
    material.addColorStop(.47, '#6cb1a9');
    material.addColorStop(1, '#3a7b80');
    ctx.fillStyle = material;
    ctx.fillRect(82, 427, 900, 785);

    for (let i = 0; i < 32; i++) {
      const x = 90 + i * 33;
      draw(ctx, `M${x} 430q-6 256 -105 389t-118 402`, null, '#ddf1d063', i % 4 === 0 ? 2.4 : 1.0);
      draw(ctx, `M101 ${483+i*24}q414 -73 882 -201`, null, '#3f6f7854', i % 4 === 0 ? 2.4 : 1.0);
    }
    draw(ctx, FABRIC_THREADS, null, '#f3ffe44d', 1.5);
    const left = 97;
    const sliderX = lerp(540, 930, open);
    const sliderY = seam(sliderX);
    const split = new Path2D(`M${left} ${seam(left)}Q${sliderX-367} ${seam(540)-155*open} ${sliderX} ${sliderY}Q${sliderX-360} ${seam(540)+230*open} ${left} ${seam(left)}Z`);

    zipperLine(ctx, seam(85)+61, seam(987)+61, '#e2f3cc97', 3, [7, 9]);
    zipperLine(ctx, seam(85)-59, seam(987)-59, '#e2f3cc97', 3, [7, 9]);
    zipperLine(ctx, seam(85), seam(987), '#294658', lerp(4, 34, ease(0, .42, t)), []);
    zipperLine(ctx, seam(85), seam(987), '#a6c5b6', lerp(0, 9, ease(.12, .55, t)), [7, 7]);
    if (open > 0) {
      draw(ctx, split, '#1b3344', INK, 5);
      ctx.save();
      ctx.clip(split);
      const lining = new Path2D();
      for (let i = 0; i < 48; i++) {
        const x = 85 + 27*i;
        lining.moveTo(x, 625);
        lining.lineTo(x - 322, 1083);
      }
      draw(ctx, lining, null, '#326273', 3);
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = ease(0, .36, t);
    ctx.translate(sliderX, sliderY);
    ctx.rotate(-.31);
    round(ctx, -22, -19, 44, 38, 8, GOLD, INK, 4);
    round(ctx, -14, 8, 28, 70, 11, CORAL, INK, 4);
    oval(ctx, 0, 54, 4.5, 7, CREAM, INK, 1.8);
    ctx.restore();
  }

  const BODY = new Path2D('M-59 -147q-65 13-65 79v160q0 56 58 65H66q58-9 58-65V-68q0-66-65-79Z');
  function atomizer(ctx, x, y, scale, rotation, press, shadow) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    if (shadow) oval(ctx, 0, 167, 128, 23, '#13243758');
    const glass = ctx.createLinearGradient(-116, 0, 118, 38);
    glass.addColorStop(0, '#204c66');
    glass.addColorStop(.18, '#74c5b8');
    glass.addColorStop(.58, '#69aca3');
    glass.addColorStop(1, '#3a6e82');
    round(ctx, -61, -185, 122, 76, 20, '#bfcfac', INK, 5);
    round(ctx, -65, -216 + press * 15, 132, 53, 13, GOLD, INK, 5);
    oval(ctx, 53, -192 + press * 15, 7, 5, INK);
    draw(ctx, BODY, glass, INK, 7);
    ctx.save();
    ctx.clip(BODY);
    draw(ctx, 'M-146 72Q-12 94 144 69V172H-145Z', '#306e7d73');
    draw(ctx, 'M-139 81Q-17 108 139 80', null, '#c3dac46e', 2.5);
    draw(ctx, 'M-93 92V-66q0-46 40-53 M87 48v44q0 26-37 36h-49', null, '#e1f3c7cc', 5);
    for (let i = 0; i < 31; i++) {
      const px = -124 + i * 13.51 % 248;
      const py = -95 + i * 27.79 % 212;
      oval(ctx, px, py, .85 + i % 3 * .35, .85 + i % 3 * .35, '#f3f1ce71');
    }
    ctx.restore();
    oval(ctx, 0, 0, 50, 50, CREAM, INK, 3);
    oval(ctx, 0, 0, 42, 42, null, '#9fb1a3', 1);
    glint(ctx, 0, 0, 23, '#437b78');
    ctx.restore();
  }

  function coast(ctx, t) {
    const dusk = ctx.createLinearGradient(524, 434, 544, 1050);
    dusk.addColorStop(0, '#573656');
    dusk.addColorStop(.43, '#bb666c');
    dusk.addColorStop(.73, '#eb8c6b');
    dusk.addColorStop(1, '#ffd98d');
    ctx.fillStyle = dusk;
    ctx.fillRect(82, 427, 900, 785);

    const sunY = 679 + t * 8;
    oval(ctx, 703, sunY, 196, 196, '#f0b16f2e');
    oval(ctx, 703, sunY, 155, 155, '#f5b66b56');
    oval(ctx, 703, sunY, 119, 119, GOLD, '#ffe195', 3);
    for (let i = 0; i < 8; i++) {
      const y = sunY + i * 23 - 83;
      const half = Math.sqrt(Math.max(0, 115*115 - (y-sunY)*(y-sunY)));
      draw(ctx, `M${703-half} ${y}h${half*2}`, null, '#eaa56a92', 2);
    }
    draw(ctx, 'M86 831Q325 794 486 825Q527 810 572 801Q597 775 638 779L688 760 746 772 776 792 822 796 887 822 981 818V1208H87Z', '#69586d');
    draw(ctx, 'M85 851Q329 828 522 859Q751 811 981 855V1207H85Z', '#507a86');
    draw(ctx, 'M90 864Q286 845 421 866Q533 895 980 859', null, '#ffcd8f7b', 3);
    for (let i = 0; i < 19; i++) {
      const y = 852 + i * 20;
      const x = 542 + Math.sin(i*.63+t*1.37)*53;
      draw(ctx, `M${x} ${y}q154 -30 287 -4t211 1`, null, i % 4 ? '#d9ddbd76' : '#ffd896ac', i % 4 ? 1.8 : 3.1);
    }
    draw(ctx, 'M81 814Q205 781 277 857Q291 879 331 887Q415 901 369 958Q320 1018 541 1084Q716 1133 848 1209H82Z', '#db9a76', '#edbf98', 3);
    draw(ctx, 'M45 823Q196 795 263 865Q301 911 311 951Q320 1003 434 1052Q545 1104 665 1208', null, '#344c57', 17);
    draw(ctx, 'M45 823Q196 795 263 865Q301 911 311 951Q320 1003 434 1052Q545 1104 665 1208', null, '#f0bd86', 2.9);
    draw(ctx, 'M75 783Q192 734 260 816Q281 849 275 898Q257 958 344 1001Q458 1054 553 1132Q588 1164 677 1221H76Z', PLUM, '#352b47', 5);
    draw(ctx, SHORE_MARKS, null, '#a16d7ba6', 2.3);
    for (let i = 0; i < 10; i++) {
      const x = 115 + 21*i;
      const y = 804 + 7*Math.sin(i*.73);
      const h = 10 + i*9%28;
      round(ctx, x, y - h, 12, h, 1.2, '#836276', '#513650', 1);
    }
  }

  // Close side view. The glass occludes the palm, with the curled fingers in front.
  const HAND = new Path2D(
    'M990 864 C914 857 851 837 813 798 C783 768 750 751 717 722 ' +
    'C687 696 665 669 636 653 C618 643 600 639 576 641 ' +
    'L531 648 C515 650 497 653 494 664 C491 674 500 682 513 683 ' +
    'C531 684 550 676 569 675 C581 674 590 681 592 693 ' +
    'C596 718 570 740 558 762 C540 795 557 831 566 861 ' +
    'C575 898 595 925 631 944 C662 961 697 959 737 943 ' +
    'C779 926 813 917 848 935 C890 954 945 984 990 997Z',
  );
  const INDEX_NAIL = new Path2D(
    'M498 665 Q506 656 520 655 Q528 658 525 664 Q515 672 500 672Z',
  );
  const HAND_CREASES = new Path2D(
    'M550 652q5 6 5 13 M556 650q5 6 5 11 ' +
    'M622 657q12 6 20 15 M679 731q34 20 39 49 ' +
    'M750 830q37 22 62 53 M837 884q15 12 24 25',
  );
  const GRIP = new Path2D(
    'M675 819 C651 815 629 820 614 826 C604 830 600 837 603 844 ' +
    'C606 852 617 854 627 851 L675 840 Q687 835 689 830Z ' +
    'M691 855 C671 850 645 853 628 861 C618 865 614 872 617 879 ' +
    'C620 886 630 888 641 884 L681 870 Q693 866 696 861Z',
  );
  const GRIP_EDGES = new Path2D(
    'M654 820 C639 820 624 823 614 826 C604 830 600 837 603 844 ' +
    'C606 852 617 854 627 851 L657 844 ' +
    'M665 854 C651 854 638 857 628 861 C618 865 614 872 617 879 ' +
    'C620 886 630 888 641 884 L671 874',
  );
  function pressHand(ctx, p, press, front = false) {
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(109 * (1 - p), -62 * (1 - p) + press * (front ? 4 : 14.1));
    if (front) {
      const pads = ctx.createLinearGradient(593, 853, 692, 866);
      pads.addColorStop(0, '#be7768');
      pads.addColorStop(.55, '#db9278');
      pads.addColorStop(1, '#dc957700');
      draw(ctx, GRIP, pads);
      draw(ctx, GRIP_EDGES, null, '#87535a', 2.2);
      draw(ctx, 'M616 837q3 4 9 4 M629 873q3 4 9 3', null, '#ebac88', 2);
    } else {
      const skin = ctx.createLinearGradient(638, 622, 801, 968);
      skin.addColorStop(0, '#f7c299');
      skin.addColorStop(.48, '#db9278');
      skin.addColorStop(1, '#b76967');
      draw(ctx, HAND, skin, '#613b51', 4);
      draw(ctx, HAND_CREASES, null, '#9c5560', 2.2);
      draw(ctx, INDEX_NAIL, '#f5d0aa', '#a66564', 1.55);
    }
    ctx.restore();
  }
  function spray(ctx, t) {
    const age = t - 7.1;
    if (age < 0 || age > 1.7) return;
    const grow = ease(0, .5, age);
    const fade = 1 - ease(.53, 1.64, age);
    ctx.save();
    ctx.globalAlpha = fade;
    for (let i = 0; i < 74; i++) {
      const q = ((i * .61803398875) % 1);
      const side = (i % 11 - 5) / 5;
      const distance = (34 + q*356) * grow;
      const x = 572 + distance;
      const y = 699 - distance * .45 + side * distance * .29;
      const r = (i % 4 + 1) * (.56 + .47*q);
      oval(ctx, x, y, r, r, i % 5 === 0 ? GOLD : CREAM);
    }
    for (let i = 0; i < 4; i++) {
      const x = 574 + (97 + i*91)*grow;
      const y = 699 - (109 + i*42)*grow + Math.sin(i*3)*21;
      glint(ctx, x, y, (6+i) * grow, CREAM);
    }
    ctx.restore();
  }

  FILM.scene({
    id: 'retoque',
    draw(ctx, input, info) {
      const t = Math.min(info.dur, Math.max(0, input));
      ctx.save();
      ctx.clip(FRAME);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      pocket(ctx, t);

      const reveal = ease(2.10, 3.84, t);
      const iris = ease(4.55, 5.48, t);
      if (reveal > 0) {
        ctx.save();
        ctx.globalAlpha = reveal;
        atomizer(ctx, lerp(438, 513, reveal), lerp(972, 885, reveal), lerp(.25, .85, reveal), lerp(-.77, -.105, reveal), 0, true);
        ctx.restore();
      }

      if (iris > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(513, 885, iris * 684, 0, Math.PI*2);
        ctx.clip();
        coast(ctx, t - 4.5);
        const press = ease(6.94, 7.12, t) * (1 - ease(7.19, 7.45, t));
        const hand = ease(5.86, 6.70, t) * (1 - ease(7.77, 8.70, t));
        pressHand(ctx, hand, press);
        atomizer(ctx, 513, 885, .94, -.042, press, true);
        pressHand(ctx, hand, press, true);
        spray(ctx, t);
        ctx.restore();
      }
      ctx.restore();
      draw(ctx, FRAME, null, INK, 3);
    },
  });
})();
