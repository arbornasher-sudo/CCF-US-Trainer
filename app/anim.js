/* Choreographed UI animations powered by Anime.js.
   Strictly disabled when prefers-reduced-motion: reduce is active, and never touches 3D drag transforms. */
window.ANIM = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ok = () => typeof anime === 'function' && !calm.matches;
  const clean = els => {
    if (!els) return;
    const list = els.length != null && !els.tagName ? Array.from(els) : [els];
    for (const el of list) if (el && el.style) { el.style.opacity = ''; el.style.transform = ''; }
  };

  function lessonEnter() {
    if (!ok()) return;
    const panel = document.getElementById('lessonBody') || document.getElementById('lesson');
    if (!panel) return;
    const heads = panel.querySelectorAll('h2, .lead, .leadd');
    const bars = panel.querySelectorAll('.prog i');
    const items = panel.querySelectorAll('.steps li');
    anime.remove([heads, bars, items]);
    const tl = anime.timeline({ easing: 'cubicBezier(0.22, 1, 0.36, 1)' });
    tl.add({
      targets: heads,
      translateY: [8, 0],
      opacity: [0, 1],
      duration: 240,
      delay: anime.stagger(25),
      complete: () => clean(heads),
    })
      .add(
        {
          targets: bars,
          scaleX: [0.3, 1],
          opacity: [0, 1],
          duration: 220,
          delay: anime.stagger(14),
          complete: () => clean(bars),
        },
        '-=180'
      )
      .add(
        {
          targets: items,
          translateX: [8, 0],
          opacity: [0, 1],
          duration: 240,
          delay: anime.stagger(16),
          complete: () => clean(items),
        },
        '-=160'
      );
  }

  function stepDone() {
    if (!ok()) return;
    const panel = document.getElementById('lessonBody') || document.getElementById('lesson');
    if (!panel) return;
    const freshBar = panel.querySelector('.prog i.fresh');
    const nowStep = panel.querySelector('.steps li.now');
    const tl = anime.timeline({ easing: 'cubicBezier(0.22, 1, 0.36, 1)' });
    if (freshBar) {
      anime.remove(freshBar);
      tl.add({
        targets: freshBar,
        scaleX: [0.15, 1],
        duration: 300,
        complete: () => clean(freshBar),
      });
    }
    if (nowStep) {
      anime.remove(nowStep);
      tl.add(
        {
          targets: nowStep,
          translateY: [8, 0],
          opacity: [0.7, 1],
          duration: 260,
          complete: () => clean(nowStep),
        },
        freshBar ? '-=200' : 0
      );
    }
  }

  function pickerOpen(dialog) {
    if (!ok() || !dialog) return;
    const cards = dialog.querySelectorAll('.groups button');
    if (!cards.length) return;
    anime.remove(cards);
    anime({
      targets: cards,
      translateY: [10, 0],
      opacity: [0, 1],
      duration: 180,
      delay: anime.stagger(8, { start: 10 }),
      easing: 'cubicBezier(0.22, 1, 0.36, 1)',
      complete: () => clean(cards),
    });
  }

  function report() {
    if (!ok()) return;
    const box = document.querySelector('#lesson .report');
    if (!box) return;
    const rows = box.querySelectorAll('dl dt, dl dd');
    anime.remove([box, rows]);
    const tl = anime.timeline({ easing: 'cubicBezier(0.22, 1, 0.36, 1)' });
    tl.add({
      targets: box,
      translateY: [10, 0],
      opacity: [0, 1],
      duration: 280,
      complete: () => clean(box),
    }).add(
      {
        targets: rows,
        translateY: [6, 0],
        opacity: [0, 1],
        duration: 200,
        delay: anime.stagger(14),
        complete: () => clean(rows),
      },
      '-=180'
    );
  }

  function toast(el) {
    if (!ok() || !el) return;
    anime.remove(el);
    anime({
      targets: el,
      translateX: ['-50%', '-50%'],
      translateY: [-8, 0],
      scale: [0.96, 1],
      duration: 220,
      easing: 'cubicBezier(0.22, 1, 0.36, 1)',
    });
  }

  function menu(el) {
    if (!ok() || !el) return;
    anime.remove(el);
    anime({
      targets: el,
      scale: [0.94, 1],
      opacity: [0, 1],
      duration: 180,
      easing: 'cubicBezier(0.22, 1, 0.36, 1)',
      complete: () => clean(el),
    });
  }

  return { lessonEnter, stepDone, pickerOpen, report, toast, menu };
})();
