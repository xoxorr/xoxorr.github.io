/* 삼각형 입자: 홈 첫 화면(.hx-field)은 진하게, 모든 페이지 배경(.hx-ambient)은 옅게.
   홈 노선도 로드맵: 역에 올리면 아래 패널에 요약, 끌어서 넘기기, 연도 버튼, 처음 그려지는 연출. */
(function () {
  const COLORS = ["#b6f36a", "#3ddc84", "#1f7a4d", "#6b7b3a", "#d9f99d", "#b6f36a", "#2dd4bf"];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let runs = [];

  function field(canvas, density, speed) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, parts = [], mx = 0, my = 0, raf = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    function size() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / density);
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, z: Math.random(),
        s: 2 + Math.random() * 7, a: Math.random() * Math.PI * 2,
        va: (Math.random() - .5) * .01, vy: -(.05 + Math.random() * .25),
        c: COLORS[(Math.random() * COLORS.length) | 0], o: .25 + Math.random() * .75,
      }));
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        if (!still) { p.y += p.vy * speed * (0.4 + p.z); p.a += p.va * speed; if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; } }
        const px = p.x + mx * (p.z * 18), py = p.y + my * (p.z * 18), s = p.s * (0.5 + p.z);
        ctx.save(); ctx.translate(px, py); ctx.rotate(p.a);
        ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .866, s * .5); ctx.lineTo(-s * .866, s * .5); ctx.closePath();
        ctx.globalAlpha = p.o * (0.35 + p.z * .65); ctx.strokeStyle = p.c; ctx.lineWidth = p.z > .8 ? 1.4 : 1; ctx.stroke();
        ctx.restore();
      }
      if (!still) raf = requestAnimationFrame(draw);
    }
    function move(e) { mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; }
    size(); draw();
    addEventListener("resize", size); addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); removeEventListener("pointermove", move); };
  }

  function metro() {
    const root = document.querySelector(".hx-metro");
    if (!root) return () => {};
    const sc = root.querySelector(".hx-metro__scroll");
    const data = JSON.parse((document.getElementById("hx-metro-data") || {}).textContent || "[]");
    const sts = [...root.querySelectorAll(".hx-st")];
    const panel = root.querySelector(".hx-panel");
    const yrs = [...root.querySelectorAll(".hx-yr")];
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    let sel = +sc.dataset.sel;
    function select(k) {
      if (k === sel || !data[k]) return; sel = k;
      const d = data[k];
      sts.forEach(s => s.classList.toggle("is-sel", +s.dataset.i === k));
      panel.querySelector('[data-f="cat"]').className = "hx-chip " + d.ck;
      panel.querySelector('[data-f="cat"]').textContent = d.cat;
      panel.querySelector('[data-f="period"]').textContent = d.period;
      panel.querySelector('[data-f="name"]').textContent = d.name;
      panel.querySelector('[data-f="sum"]').textContent = d.sum;
      panel.querySelector('[data-f="tags"]').innerHTML = d.tags.map(t => "<span>" + esc(t) + "</span>").join("");
      panel.querySelector('[data-f="href"]').setAttribute("href", d.href);
      panel.classList.remove("is-swap"); void panel.offsetWidth; panel.classList.add("is-swap");
    }
    sts.forEach(s => {
      const k = +s.dataset.i;
      s.addEventListener("mouseenter", () => select(k));
      s.addEventListener("focus", () => select(k));
      s.addEventListener("click", e => { if (s.dataset.touch === "1" && sel !== k) { e.preventDefault(); select(k); } });
      s.addEventListener("pointerdown", e => { s.dataset.touch = e.pointerType === "mouse" ? "0" : "1"; });
    });
    const firstSel = sts.find(s => +s.dataset.i === sel); if (firstSel) firstSel.classList.add("is-sel");
    // 전체 보기: 가로 좌표만 화면 폭 비율로 줄인다(점 크기와 선 두께는 그대로)
    const track = root.querySelector(".hx-metro__track"), svg = root.querySelector(".hx-metro__svg");
    const W = +sc.dataset.w, posd = [...root.querySelectorAll("[data-x]")].filter(e => !e.classList.contains("hx-yr"));
    const fitBtn = root.querySelector(".hx-fit");
    let fit = false;
    try { fit = localStorage.getItem("hx-metro-fit") === "1"; } catch (e) {}
    function layout() {
      const s = fit ? Math.min(1, (sc.clientWidth - 8) / W) : 1;
      root.classList.toggle("is-fit", fit);
      fitBtn.setAttribute("aria-pressed", fit ? "true" : "false");
      fitBtn.textContent = fit ? "크게 보기" : "전체 보기";
      track.style.width = W * s + "px"; svg.setAttribute("width", W * s);
      posd.forEach(e => { e.style.left = (+e.dataset.x * s) + "px"; });
      // 접었을 때 연도는 '20처럼 줄이고, 그래도 겹치면 뒤의 것을 숨긴다
      let last = -1e9;
      root.querySelectorAll(".hx-yl").forEach(e => {
        const x = +e.dataset.x * s;
        e.textContent = fit ? "’" + e.dataset.y.slice(2) : e.dataset.y;
        e.style.visibility = fit && x - last < 30 ? "hidden" : "";
        if (e.style.visibility !== "hidden") last = x;
      });
    }
    fitBtn.addEventListener("click", () => {
      fit = !fit; try { localStorage.setItem("hx-metro-fit", fit ? "1" : "0"); } catch (e) {}
      layout(); if (!fit) sc.scrollLeft = sc.scrollWidth;
    });
    const onResize = () => { if (fit) layout(); };
    addEventListener("resize", onResize);
    layout();
    // 처음엔 최신 쪽(오른쪽 끝)을 보여 준다
    sc.scrollLeft = sc.scrollWidth;
    // 마우스로 끌어서 넘기기
    let down = null, moved = false;
    const pd = e => { if (fit || e.pointerType !== "mouse" || e.button !== 0) return; down = { x: e.clientX, l: sc.scrollLeft }; moved = false; };
    const pm = e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 4) { moved = true; sc.classList.add("is-drag"); } sc.scrollLeft = down.l - dx; };
    const pu = () => { down = null; setTimeout(() => sc.classList.remove("is-drag"), 0); };
    sc.addEventListener("pointerdown", pd); addEventListener("pointermove", pm); addEventListener("pointerup", pu);
    sc.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    // 연도 버튼과 화살표
    const go = x => sc.scrollTo({ left: x - 30, behavior: still ? "auto" : "smooth" });
    yrs.forEach(b => b.addEventListener("click", () => go(+b.dataset.x)));
    root.querySelectorAll(".hx-arrow").forEach(b => b.addEventListener("click", () => sc.scrollBy({ left: +b.dataset.dir * sc.clientWidth * 0.7, behavior: still ? "auto" : "smooth" })));
    function mark() {
      const mid = sc.scrollLeft + 40;
      let on = yrs[0];
      yrs.forEach(b => { if (+b.dataset.x <= mid + sc.clientWidth * 0.5) on = b; });
      yrs.forEach(b => b.classList.toggle("is-on", b === on));
    }
    sc.addEventListener("scroll", mark, { passive: true }); mark();
    // 그려지는 연출
    if (still) root.classList.add("is-drawn");
    else { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { root.classList.add("is-drawn"); io.disconnect(); } }, { threshold: .25 }); io.observe(root); }
    return () => { removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); removeEventListener("resize", onResize); };
  }

  function init() {
    runs.forEach(stop => stop()); runs = [];
    document.documentElement.classList.add("hx-js");
    runs.push(metro());
    let amb = document.querySelector("canvas.hx-ambient");
    if (!amb) { amb = document.createElement("canvas"); amb.className = "hx-ambient"; amb.setAttribute("aria-hidden", "true"); document.body.prepend(amb); }
    runs.push(field(amb, 26000, .5));
    document.querySelectorAll("canvas.hx-field").forEach(c => runs.push(field(c, 1500, 1)));
  }
  if (window.document$) window.document$.subscribe(init);
  else document.addEventListener("DOMContentLoaded", init);
})();
