/* Choreographed UI animations powered by Anime.js.
   Strictly disabled when prefers-reduced-motion: reduce is active, and never touches 3D drag transforms. */
window.ANIM = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ok = () => typeof anime === 'function' && !calm.matches;

  function lessonEnter() {
    if (!ok()) return;
    const panel = document.getElementById('lesson');
    if (!panel) return;
    const tl = anime.timeline({ easing: 'cubicBezier(0.22, 1, 0.36, 1)' });
    tl.add({
      targets: panel.querySelectorAll('h2, .lead, .leadd'),
      translateY: [10, 0],
      opacity: [0, 1],
      duration: 340,
      delay: anime.stagger(40),
    })
      .add(
        {
          targets: panel.querySelectorAll('.prog i'),
          scaleX: [0.2, 1],
          opacity: [0, 1],
          duration: 320,
          delay: anime.stagger(24),
        },
        '-=240'
      )
      .add(
        {
          targets: panel.querySelectorAll('.steps li'),
          translateX: [12, 0],
          opacity: [0, 1],
          duration: 360,
          delay: anime.stagger(28),
        },
        '-=220'
      );
  }

  function stepDone() {
    if (!ok()) return;
    const panel = document.getElementById('lesson');
    if (!panel) return;
    const freshBar = panel.querySelector('.prog i.fresh');
    const nowStep = panel.querySelector('.steps li.now');
    const tl = anime.timeline({ easing: 'spring(1, 88, 12, 0)' });
    if (freshBar) {
      tl.add({
        targets: freshBar,
        scaleX: [0.1, 1],
        duration: 460,
      });
    }
    if (nowStep) {
      tl.add(
        {
          targets: nowStep,
          translateY: [10, 0],
          scale: [0.985, 1],
          opacity: [0.3, 1],
          duration: 420,
        },
        freshBar ? '-=320' : 0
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
      translateY: [14, 0],
      opacity: [0, 1],
      duration: 420,
      delay: anime.stagger(26, { start: 40 }),
      easing: 'cubicBezier(0.22, 1, 0.36, 1)',
    });
  }

  function report() {
    if (!ok()) return;
    const box = document.querySelector('#lesson .report');
    if (!box) return;
    const tl = anime.timeline({ easing: 'cubicBezier(0.22, 1, 0.36, 1)' });
    tl.add({
      targets: box,
      translateY: [14, 0],
      scale: [0.97, 1],
      opacity: [0, 1],
      duration: 420,
    }).add(
      {
        targets: box.querySelectorAll('dl dt, dl dd'),
        translateY: [8, 0],
        opacity: [0, 1],
        duration: 300,
        delay: anime.stagger(22),
      },
      '-=260'
    );
  }

  function toast(el) {
    if (!ok() || !el) return;
    anime.remove(el);
    anime({
      targets: el,
      translateX: ['-50%', '-50%'],
      translateY: [14, 0],
      scale: [0.95, 1],
      duration: 340,
      easing: 'spring(1, 90, 13, 0)',
    });
  }

  function menu(el) {
    if (!ok() || !el) return;
    anime.remove(el);
    anime({
      targets: el,
      scale: [0.92, 1],
      opacity: [0, 1],
      duration: 240,
      easing: 'cubicBezier(0.22, 1, 0.36, 1)',
    });
  }

  return { lessonEnter, stepDone, pickerOpen, report, toast, menu };
})();
