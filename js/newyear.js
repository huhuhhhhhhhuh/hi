(function () {
  var g = document.getElementById("garland"),
    cord = document.getElementById("cord"),
    c = document.getElementById("snow"),
    x = c.getContext("2d"),
    still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    W,
    H,
    flakes = [],
    off = false;
  try {
    off = localStorage.getItem("reka-garland") === "off";
  } catch (e) {}
  function lights() {
    document.body.classList.toggle("lights-off", off);
    cord.setAttribute("aria-pressed", String(!off));
  }
  cord.onclick = g.onclick = function () {
    off = !off;
    try {
      localStorage.setItem("reka-garland", off ? "off" : "on");
    } catch (e) {}
    lights();
  };
  function size() {
    var old = W;
    W = c.width = innerWidth;
    H = c.height = innerHeight;
    var lamp =
      '<i><svg width="96" height="24" viewBox="0 0 96 24"><path class="wire" d="M0 3Q48 13 96 3"/><rect class="cap" x="46" y="7.5" width="4" height="4" rx="1"/><ellipse class="bulb" cx="48" cy="15.5" rx="3.5" ry="4.5"/></svg></i>';
    var n = Math.ceil(W / 96) + 1;
    g.innerHTML = new Array(n + 1).join(lamp);
    var hang = g.children[n - 2].getBoundingClientRect().left;
    if (hang > W - 16) hang -= 96;
    cord.style.left = hang - 12 + "px";
    if (W === old) return;
    flakes = [];
    for (var i = 0, m = Math.min(55, Math.round((W * H) / 26000)); i < m; i++)
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.8 + Math.random() * 1.8,
        p: Math.random() * 6.3,
      });
  }
  function draw() {
    x.clearRect(0, 0, W, H);
    x.fillStyle = "#eef5fc";
    flakes.forEach(function (f) {
      if (!still) {
        f.y += 0.06 + f.r * 0.05;
        f.p += 0.004;
        f.x += Math.sin(f.p) * 0.12;
        if (f.y > H + 4) {
          f.y = -4;
          f.x = Math.random() * W;
        }
      }
      x.globalAlpha = 0.16 + f.r / 11;
      x.beginPath();
      x.arc(f.x, f.y, f.r, 0, 6.3);
      x.fill();
    });
    if (!still) requestAnimationFrame(draw);
  }
  addEventListener("resize", function () {
    size();
    if (still) draw();
  });
  lights();
  size();
  draw();

  var el = document.querySelector(".shell"),
    cap = document.createElement("canvas"),
    k = devicePixelRatio || 1,
    TOP = 26,
    w = 0,
    left = [];
  cap.className = "cap-snow";
  cap.setAttribute("aria-hidden", "true");
  el.appendChild(cap);
  var cx = cap.getContext("2d");
  function paint() {
    cx.clearRect(0, 0, w, 44);
    var up = [],
      low = [];
    left.forEach(function (m, i) {
      var d = Math.min(i * 4, w - i * 4),
        e = Math.sin((Math.min(1, Math.max(0, d) / 40) * Math.PI) / 2) * m;
      up.push([
        i * 4,
        TOP - (8 + 2.5 * Math.sin(i / 12) + 1.5 * Math.sin(i / 5)) * e,
      ]);
      low.push([i * 4, TOP + (4 + 2 * Math.sin(i / 8 + 2)) * e]);
    });
    cx.beginPath();
    up.concat(low.reverse()).forEach(function (p) {
      cx.lineTo(p[0], p[1]);
    });
    var gr = cx.createLinearGradient(0, TOP - 12, 0, TOP + 8);
    gr.addColorStop(0, "#eef3f9");
    gr.addColorStop(1, "#c3d4e8");
    cx.fillStyle = gr;
    cx.fill();
  }
  function setup() {
    if (w === el.offsetWidth) return;
    w = el.offsetWidth;
    left = new Array(Math.floor(w / 4) + 1).fill(1);
    cap.width = w * k;
    cap.height = 44 * k;
    cap.style.width = w + "px";
    cap.style.left = -el.clientLeft + "px";
    cap.style.top = -(TOP + el.clientTop) + "px";
    cx.setTransform(k, 0, 0, k, 0, 0);
    paint();
  }
  function brush(px, py) {
    var b = el.getBoundingClientRect();
    if (py < b.top - 26 || py > b.top + 16) return;
    left = left.map(function (m, i) {
      var d = Math.abs(b.left + i * 4 - px);
      return d < 22 ? Math.max(0, m - 0.22 * (1 - (d * d) / 484)) : m;
    });
    paint();
  }
  document.addEventListener("mousemove", function (e) {
    brush(e.clientX, e.clientY);
  });
  ["touchstart", "touchmove"].forEach(function (n) {
    document.addEventListener(
      n,
      function (e) {
        brush(e.touches[0].clientX, e.touches[0].clientY);
      },
      { passive: true },
    );
  });
  setInterval(function () {
    if (
      !left.some(function (m) {
        return m < 1;
      })
    )
      return;
    left = left.map(function (m) {
      return Math.min(1, m + 0.006);
    });
    paint();
  }, 200);
  new ResizeObserver(setup).observe(el);
})();
