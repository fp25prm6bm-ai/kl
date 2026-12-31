// Page behaviour: grain, the clip tool, the chapter wheel, windows, the sum, checkout.
{
  const { clamp } = CB, $ = id => document.getElementById(id);
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  { // Film grain, one tile
    const c = document.createElement('canvas'); c.width = c.height = 180;
    const g = c.getContext('2d'), d = g.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * Math.random() ** 3; }
    g.putImageData(d, 0, 0);
    document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
  }

  { // Counted parts of the line diagrams
    const rand = CB.rng(4), bars = [];
    for (let i = 0; i < 74; i++) {
      const x = 14 + i * 7.3, good = x > 204 && x < 340, h = good ? 20 + rand() * 40 : 3 + rand() * 9;
      bars.push(`M${x.toFixed(1)} ${(88 - h).toFixed(1)}v${(h * 2).toFixed(1)}`);
    }
    $('dWave').innerHTML = `<path d="${bars.join('')}"/>`;
    $('dDots').innerHTML = Array.from({ length: 100 }, (_, i) => { const on = [17, 42, 68, 71].includes(i); return `<circle class="f" cx="${20 + i % 10 * 16.5}" cy="${34 + (i / 10 | 0) * 16.5}" r="${on ? 5 : 1.7}" opacity="${on ? 1 : 0.5}"/>`; }).join('');
    const row = (y, on) => Array.from({ length: 14 }, (_, i) => `<rect x="${14 + i * 27}" y="${y}" width="20" height="20" rx="2" ${on(i) ? 'class="f"' : 'class="t"'}/>`).join('');
    $('dOnce').innerHTML = row(56, i => i === 6);
    $('dDaily').innerHTML = row(156, () => true);
  }

  { // Try a cut
    const LEN = 84, START = 23, END = 57;
    const script = [
      [0, 1, "So yeah, that was the year we moved the shop."],
      [6, 0, "Right. And how's the parking there now?"],
      [11, 1, "Better, honestly. You can get two vans in."],
      [17, 0, "Okay, I wanted to ask you about hiring."],
      [23, 1, "I hired the only person who was late."],
      [28, 1, "Everyone else was early and had nothing to say about it."],
      [34, 1, "She walked in and said, your sign's wrong, the bus stops over the road."],
      [42, 1, "She'd already fixed the directions on our website."],
      [48, 0, "Before the interview?"],
      [51, 1, "Before she sat down. She runs the whole place now."],
      [58, 0, "That's brilliant. And you still do the Saturday market?"],
      [64, 1, "We do, yeah. Nine till two."],
      [69, 0, "Nice. What sells best there?"],
      [74, 1, "Depends on the weather, really."],
    ];
    let a = 17, b = 68, pos = 17, playing = !CB.still();
    const list = $('lines'), track = $('track'), gripIn = $('gripIn'), gripOut = $('gripOut');
    list.innerHTML = script.map(([t, , s], i) => `<li><button type="button" data-i="${i}"><span>${clock(t)}</span><span>${s}</span></button></li>`).join('');
    const rows = [...list.children], lineAt = t => { let i = 0; while (i < 13 && script[i + 1][0] <= t) i++; return i; };
    const endOf = i => i < 13 ? script[i + 1][0] : LEN;

    const rand = CB.rng(8), loud = Array.from({ length: LEN * 4 }, (_, i) => {
      const t = i / 4, k = lineAt(t), u = (t - script[k][0]) / (endOf(k) - script[k][0]);
      return u > 0.86 ? 0.03 : (0.18 + 0.7 * rand() * (0.6 + 0.4 * Math.sin(t * 5))) * (script[k][1] ? 1 : 0.55);
    });
    const wave = $('waveCanvas'), g = wave.getContext('2d');
    const paint = CB.scene(wave, {
      frame(t, dt, w, h, px) {
        g.clearRect(0, 0, w, h);
        const n = Math.min(loud.length, Math.floor(w / (3.4 * px))), from = a ?? pos, to = b ?? (a === null ? pos : Math.max(pos, a));
        if (to > from) { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(143,220,255,.2)'); f.addColorStop(1, 'rgba(143,220,255,.04)'); g.fillStyle = f; g.fillRect(from / LEN * w, 0, (to - from) / LEN * w, h); }
        for (let i = 0; i < n; i++) {
          const s = i / n * LEN, v = loud[Math.floor(i / n * loud.length)], y = Math.max(1.5 * px, v * h * 0.44);
          g.fillStyle = s >= from && s <= to && to > from ? '#fff' : 'rgba(255,255,255,.3)';
          g.fillRect(i / n * w, h / 2 - y, 1.6 * px, y * 2);
        }
        g.fillStyle = '#fff'; g.fillRect(pos / LEN * w - px, 0, 2 * px, h);
      },
    });

    const say = (dt, dd, ok, head, text) => { dt.textContent = head; dd.textContent = text; dt.className = ok ? 'ok' : ''; };
    const judge = () => {
      if (a === null) say($('vInT'), $('vIn'), 0, 'Start', "Not marked yet. Wait for a line that would stop you scrolling.");
      else say($('vInT'), $('vIn'), Math.abs(a - START) <= 1, 'Start ' + clock(a),
        a < START - 1 ? `That's ${Math.round(START - a)} seconds of warm-up. Bring the start in to the first line that makes you curious.`
          : a > START + 1 ? "You've cut the line that makes people stop. It comes earlier." : 'Opens on the odd fact. That works with no context at all.');
      if (b === null) say($('vOutT'), $('vOut'), 0, 'End', 'Not marked yet. Stop once the story has paid off.');
      else say($('vOutT'), $('vOut'), b >= END - 1 && b <= END + 2, 'End ' + clock(b),
        b < END - 1 ? 'It stops before the payoff. People need to hear how it turned out.'
          : b > END + 2 ? "The story is over and they're chatting. Stop on the last good word." : 'Ends on the last good word, before the talk drifts.');
    };
    const place = (el, v, lo, hi) => {
      el.hidden = v === null; if (v === null) return;
      el.style.left = v / LEN * 100 + '%';
      for (const [k, x] of [['valuemin', lo], ['valuemax', hi], ['valuenow', Math.round(v)], ['valuetext', clock(v)]]) el.setAttribute('aria-' + k, x);
    };
    const cap = $('clipCaption'); let words = '';
    const show = () => {
      const i = lineAt(pos), [t, guest, text] = script[i], w = text.split(' '), k = clamp((pos - t) / ((endOf(i) - t) * 0.86));
      const size = 3, at = Math.min(w.length - 1, Math.floor(k * w.length)), s = Math.floor(at / size) * size, now = w.slice(s, Math.min(s + size, CB.still() ? 99 : at + 1)).join(' ');
      if (now !== words) cap.textContent = words = now;
      CB.clip.guest = !!guest; CB.clip.talking = playing && k < 1;
      rows.forEach((r, j) => { r.classList.toggle('now', j === i); r.classList.toggle('in', a !== null && b !== null && script[j][0] < b - 0.5 && endOf(j) > a + 0.5); });
    };
    const render = () => {
      place(gripIn, a, 0, LEN); place(gripOut, b, 0, LEN); judge(); show();
      $('clipLength').textContent = a !== null && b !== null ? clock(b - a) : '';
      $('play').textContent = playing ? 'Pause' : a !== null && b !== null ? 'Play the clip' : 'Play';
      paint.poke(); CB.clip.scene?.poke();
    };
    const setIn = v => { a = clamp(v, 0, LEN - 3); if (b !== null && b < a + 3) b = null; render(); };
    const setOut = v => { b = clamp(v, 3, LEN); if (a !== null && a > b - 3) a = null; if (a !== null) pos = a; render(); };
    const hit = (i, fn) => { CB.keys.want[i] = 1; CB.keys.scene?.poke(); setTimeout(() => { CB.keys.want[i] = 0; CB.keys.scene?.poke(); }, 170); fn(Math.round(pos)); };
    $('keyIn').onclick = () => hit(0, setIn);
    $('keyOut').onclick = () => hit(1, setOut);
    $('play').onclick = () => { playing = !playing; render(); };
    $('again').onclick = () => { a = b = null; pos = 0; playing = !CB.still(); render(); };
    list.onclick = e => { const r = e.target.closest('button'); if (r) { pos = script[r.dataset.i][0]; render(); } };

    const tool = $('try'); let seen = false;
    const watch = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }, { threshold: 0.15 });
    watch.observe(tool);
    addEventListener('keydown', e => {
      if (!seen || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'i') hit(0, setIn); else if (k === 'o') hit(1, setOut);
    });
    const timeAt = e => { const r = track.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width) * LEN; };
    track.addEventListener('pointerdown', e => { if (e.target.closest('.grip')) return; pos = timeAt(e); render(); });
    for (const [el, isIn] of [[gripIn, 1], [gripOut, 0]]) {
      const move = v => { if (isIn) { a = clamp(Math.round(v), 0, (b ?? LEN) - 3); pos = a; } else { b = clamp(Math.round(v), (a ?? 0) + 3, LEN); pos = Math.max(a ?? 0, b - 3); } render(); };
      el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); e.preventDefault(); el.focus({ preventScroll: true }); });
      el.addEventListener('pointermove', e => { if (el.hasPointerCapture(e.pointerId)) move(timeAt(e)); });
      el.addEventListener('keydown', e => {
        const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5 }[e.key];
        if (d) { e.preventDefault(); move((isIn ? a : b) + d); }
      });
    }
    let last = performance.now();
    const tick = now => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (playing && seen) {
        pos += dt * (a !== null && b !== null ? 1.6 : 2.4);
        if (a !== null && b !== null) { if (pos >= b || pos < a) pos = a; } else if (pos >= LEN) pos = a ?? 0;
        show();
      }
      requestAnimationFrame(tick);
    };
    render(); requestAnimationFrame(tick);
  }

  { // Chapters
    const chapters = [
      ['What clipping is', 'The two ways clippers earn, client work and revenue share, and how they fit together.'],
      ['Why the market is real', 'Why creators, platforms and brands all want short clips, and why so few make their own.'],
      ['Your setup', 'The computer you need, a free editor, and a filing system that still works with six clients.'],
      ['Hooks and retention', 'Five ways to open a clip, how to read a retention graph, and captions people can follow.'],
      ['Your first client', 'A portfolio in seven days, where to look, what to write and what to charge.'],
      ['Revenue share', 'How TikTok, YouTube and Instagram pay, how to find a partner and how to split it.'],
      ['Picking a niche', 'Finance, self-improvement, health, technology and gaming, one at a time.'],
      ['Each app in turn', 'What TikTok, Shorts and Reels reward, and what to change between them.'],
      ['The 90-day plan', 'Week by week to begin with, then month by month.'],
      ['Keeping clients', 'Turnaround times, revisions, and how a small job turns into a bigger one.'],
      ['Scaling up', "What to do when you've run out of hours, and who to hire first."],
      ['Reading the numbers', 'What to log for every clip, and what to look for after thirty of them.'],
      ['The slow start', 'The months when little seems to happen, and how to get through them.'],
      ['The toolkit', "Every tool by job, with what's free and what can wait."],
      ['Income scenarios', 'Part time, full time and flat out, month by month.'],
    ];
    const wheel = $('wheel'), section = $('inside'), about = $('about'), no = $('chapterNo');
    wheel.innerHTML = chapters.map(([t], i) => `<li><button type="button" data-i="${i}">${t}</button></li>`).join('');
    const items = [...wheel.children]; let at = -1, now = 0, drawn = -9;
    const target = () => { const r = section.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) * (chapters.length - 1); };
    wheel.onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
    const go = i => scrollTo({ top: section.offsetTop + (section.offsetHeight - innerHeight) * i / (chapters.length - 1), behavior: CB.still() ? 'auto' : 'smooth' });
    wheel.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) go(+e.target.dataset.i); });
    const turn = () => {
      const t = target(), r = section.getBoundingClientRect();
      if (r.top < innerHeight * 1.2 && r.bottom > -200) {
        now = CB.still() ? Math.round(t) : now + (t - now) * 0.14;
        if (Math.abs(now - drawn) > 0.0008) {
          drawn = now;
          const phone = innerWidth <= 720;
          items.forEach((li, i) => {
            const d = i - now, n = Math.min(4, Math.round(Math.abs(d)));
            li.style.transform = `rotate(${(d * (phone ? 9.5 : 10.5)).toFixed(2)}deg)`;
            li.style.opacity = Math.max(0, 1 - Math.abs(d) * 0.62 + Math.max(0, Math.abs(d) - 1) * 0.47).toFixed(3) * (Math.abs(d) > 3.6 ? 0 : 1);
            if (li.dataset.n !== String(n)) { li.dataset.n = n; li.style.filter = n ? `blur(${n * 1.7}px)` : 'none'; }
          });
          CB.house.at = now * 8 / (chapters.length - 1); CB.house.scene.poke();
        }
        const i = Math.round(now);
        if (i !== at) { at = i; about.textContent = chapters[i][1]; no.textContent = 'Part ' + (i + 1); }
      }
      requestAnimationFrame(turn);
    };
    turn();
  }

  { // Windows: drag by the title bar, tap to raise
    const screen = $('screen'); let top = 3;
    screen.querySelectorAll('.win').forEach((w, i) => {
      w.style.zIndex = i + 1;
      const bar = w.querySelector('h3'); let dx = 0, dy = 0, sx, sy;
      w.addEventListener('pointerdown', () => { w.style.zIndex = ++top; });
      bar.addEventListener('pointerdown', e => { bar.setPointerCapture(e.pointerId); sx = e.clientX - dx; sy = e.clientY - dy; w.classList.add('drag'); });
      bar.addEventListener('pointermove', e => {
        if (!bar.hasPointerCapture(e.pointerId)) return;
        const s = screen.getBoundingClientRect(), x = w.offsetLeft, y = w.offsetTop;
        dx = clamp(e.clientX - sx, 60 - x - w.offsetWidth, s.width - 60 - x); dy = clamp(e.clientY - sy, -y, s.height - 40 - y);
        w.style.transform = `translate(${dx}px,${dy}px)`;
      });
      for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => w.classList.remove('drag'));
    });
  }

  { // The sum
    const money = n => '$' + Math.round(n).toLocaleString('en-US');
    // 0, then 10,000 to 5 million on a curve, rounded to two figures.
    const views = v => { if (!v) return 0; const n = 1e4 * Math.pow(500, v / 100), m = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / m) * m; };
    let wait;
    const run = () => {
      const c = +$('clients').value, f = +$('fee').value, v = views(+$('shared').value), work = c * f, share = v / 1000 * 0.4 * 0.4, month = work + share;
      $('oClients').textContent = c; $('oFee').textContent = money(f); $('oShared').textContent = v.toLocaleString('en-US');
      $('sumText').textContent = `${money(month)} a month: ${money(work)} from clients and ${money(share)} as your share of the views.`;
      clearTimeout(wait); wait = setTimeout(() => CB.dust.say(money(month)), 140);
    };
    $('sum').addEventListener('input', run);
    $('sum').addEventListener('submit', e => e.preventDefault());
    run();
  }

  { // Checkout
    const url = document.body.dataset.checkout, b = $('checkout');
    if (url) b.href = url;
    else b.addEventListener('click', e => { e.preventDefault(); $('soon').textContent = 'Checkout opens soon.'; });
  }
}
