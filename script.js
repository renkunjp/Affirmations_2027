// Affirmations come from Affirmations.txt, picked by main.py
// [file name, glow colour]
const stickers = [
  ["anastasya_feodorovna_snezhnaya","#6f9dff"], ["ayase_miharu","#b48ae8"],
  ["evernight","#ff6b9a"], ["kirigaya_kazuto","#56c8e8"],
  ["robin","#9fb4ff"], ["shinomiya_kaguya","#ff6f61"]
];
const $ = id => document.getElementById(id);
const phone = document.querySelector(".phone"), ring = $("ring"), winner = $("winner"),
      card = $("card"), button = $("draw"), canvas = $("fx"), ctx = canvas.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const imgs = stickers.map(([name]) => {
  const img = new Image();
  img.src = `stickers/${name}.webp`;
  img.alt = "";
  ring.appendChild(img);
  return img;
});
let angle = 0, spinning = false, idle = true;

function place() {
  const r = ring.offsetWidth * 1.05;
  imgs.forEach((img, i) => {
    const a = (angle + i * 60) * Math.PI / 180, depth = (Math.cos(a) + 1) / 2;
    img.style.transform = `translate3d(${Math.sin(a) * r}px,0,${(Math.cos(a) - 1) * r}px) rotateY(${Math.sin(a) * 35}deg)`;
    img.style.opacity = .35 + .65 * depth;
    img.style.zIndex = Math.round(depth * 100);
  });
}
(function loop() {
  if (idle && !calm) angle += .25;
  place();
  requestAnimationFrame(loop);
})();

button.onclick = () => {
  if (spinning) return;
  spinning = true; idle = false; button.disabled = true;
  phone.classList.remove("done");
  card.textContent = "Spinning…";

  const words = runMain(); // main.py chooses the affirmation
  const who = Math.floor(Math.random() * stickers.length);

  const from = angle % 360;
  const to = -who * 60 - 360 * (calm ? 0 : 4);
  const time = calm ? 300 : 3600;
  let start;
  requestAnimationFrame(function spin(now) {
    start ??= now;
    const t = Math.min((now - start) / time, 1);
    angle = from + (to - from) * (1 - (1 - t) ** 4);
    t < 1 ? requestAnimationFrame(spin) : setTimeout(reveal, 350, who, words);
  });
};

function reveal(who, words) {
  const [name, glow] = stickers[who];
  winner.src = imgs[who].src;
  winner.alt = name.replaceAll("_", " ");
  phone.style.setProperty("--glow", glow);
  phone.classList.add("done");
  card.innerHTML = "<div>" + words.split(" ")
    .map((w, i) => `<span style="animation-delay:${.3 + i * .09}s">${w}</span>`).join(" ") + "</div>";
  button.textContent = "✦ Draw again ✦";
  button.disabled = false;
  spinning = false;
  navigator.vibrate?.([30, 40, 60]);
  if (!calm) burst(glow);
}

function burst(glow) {
  const w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight;
  const bits = Array.from({ length: 130 }, () => {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 9;
    return { x: w / 2, y: h * .4, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4,
             size: 4 + Math.random() * 7, color: [glow, "#ffd97a", "#fff"][Math.random() * 3 | 0] };
  });
  cancelAnimationFrame(burst.id);
  let frame = 0;
  (function draw() {
    ctx.clearRect(0, 0, w, h);
    if (++frame > 110) return;
    ctx.globalAlpha = Math.min(1, (110 - frame) / 40);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vx *= .96; b.vy = b.vy * .96 + .22;
      const s = b.size;
      ctx.fillStyle = b.color;
      ctx.beginPath(); // four-point star
      ctx.moveTo(b.x, b.y - s);
      for (const [dx, dy] of [[s, 0], [0, s], [-s, 0], [0, -s]]) ctx.quadraticCurveTo(b.x, b.y, b.x + dx, b.y + dy);
      ctx.fill();
    }
    burst.id = requestAnimationFrame(draw);
  })();
}

// twinkling stars and shooting stars
{
  const sky = $("sky"), c = sky.getContext("2d");
  const stars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), r: .4 + Math.random() ** 3 * 2, p: Math.random() * 7 }));
  let shot = null;
  new ResizeObserver(() => { sky.width = sky.clientWidth; sky.height = sky.clientHeight; paint(0); }).observe(sky);
  function paint(t) {
    const w = sky.width, h = sky.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#fff";
    for (const s of stars) {
      c.globalAlpha = .35 + .65 * Math.abs(Math.sin(t / 900 + s.p));
      c.beginPath(); c.arc(s.x * w, s.y * h, s.r, 0, 7); c.fill();
    }
    if (!shot && Math.random() < .008) shot = { x: Math.random() * w, y: Math.random() * h * .35, life: 1 };
    if (shot) {
      const g = c.createLinearGradient(shot.x, shot.y, shot.x - 70, shot.y - 35);
      g.addColorStop(0, "#fff"); g.addColorStop(1, "#fff0");
      c.globalAlpha = shot.life; c.strokeStyle = g; c.lineWidth = 2;
      c.beginPath(); c.moveTo(shot.x, shot.y); c.lineTo(shot.x - 70, shot.y - 35); c.stroke();
      shot.x += 7; shot.y += 3.5; shot.life -= .02;
      if (shot.life <= 0) shot = null;
    }
    c.globalAlpha = 1;
  }
  if (!calm) requestAnimationFrame(function tick(t) { paint(t); requestAnimationFrame(tick); });
}


// ===== run the real main.py in the browser (Pyodide) =====
let python, printed = "";
function runMain() {
  python.runPython('import runpy; runpy.run_path("main.py")');
  return printed; // whatever main.py printed
}
(async () => {
  try {
    python = await loadPyodide();
    for (const name of ["main.py", "Affirmations.txt"]) {
      const res = await fetch(name, { cache: "no-cache" });
      if (!res.ok) throw new Error(`${name} not found`);
      python.FS.writeFile(name, await res.text());
    }
    python.setStdout({ batched: line => printed = line });
    button.textContent = "✦ Draw my words ✦";
    button.disabled = false;
  } catch (error) {
    console.error(error);
    button.textContent = "Python didn't load";
    card.textContent = "Please check your connection and refresh the page.";
  }
})();
