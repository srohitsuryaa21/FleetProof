"use strict";

// Collapse duplicate observations while preserving every transition.
function series(source, period) {
  const changes = source.filter(
    (row, i) => !i || row.slice(1).some((n, j) => source[i - 1][j + 1] !== n),
  );
  function at(t) {
    const phase = ((t % period) + period) % period;
    let lo = 0,
      hi = changes.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (changes[mid][0] <= phase) lo = mid;
      else hi = mid;
    }
    return changes[lo];
  }
  return at;
}

function createMonitor() {
  const el = (id) => document.getElementById(id);
  const plot = el("history");
  const tooltip = el("hover");
  const channels = ["running", "pending"];
  let at, start, elapsed, paused, pointer, max;
  const now = () => (paused ? elapsed : (performance.now() - start) / 1000);
  function render() {
    const t = Math.floor(now());
    const seconds = Number(el("window").value);
    const width = plot.clientWidth;
    if (!width) return;
    const left = 36,
      right = width - 17;
    const x = (i) => left + (i / seconds) * (right - left);
    const y = (v) => 178 - (v / max) * 158;
    const current = at(t);
    el("pending").textContent = current[1];
    el("running").textContent = current[2];
    el("total").textContent = current[3];
    let svg = "";
    for (let i = 0; i <= 3; i++) {
      const v = Math.round((i * max) / 3);
      const offset = (seconds * i) / 3;
      const ago = seconds - offset;
      const label = ago ? (ago % 60 ? ago + "s" : ago / 60 + "m") : "0s";
      svg += `<path d="M${left} ${y(v)} H${right}" stroke="#354252"/>
        <text text-anchor="end" x="28" y="${y(v) + 4}">${v}</text>
        <text x="${x(offset)}" text-anchor="middle" y="201">${label}</text>`;
    }
    for (const [j, color] of [
      [1, "#ffbf45"],
      [2, "#64dfad"],
    ]) {
      if (
        el("show-" + channels[2 - j]).getAttribute("aria-pressed") === "false"
      )
        continue;
      let value = at(t - seconds)[j];
      let path = "M" + left + " " + y(value);
      for (let i = 1; i <= seconds; i++) {
        const next = at(t - seconds + i)[j];
        if (next !== value) {
          path += " H" + x(i) + " V" + y(next);
          value = next;
        }
      }
      path += " H" + right;
      svg += `<path d="${path} V178 H${left}Z" fill="${color}" opacity=".12"/>
        <path d="${path}" stroke="${color}" stroke-width="2.5" fill="none"/>
        <circle cx="${right}" cy="${y(value)}" r="4" fill="${color}"/>`;
    }
    tooltip.hidden = pointer == null;
    if (pointer != null) {
      const px = Math.min(right, Math.max(left, pointer));
      const age = Math.round(((right - px) * seconds) / (right - left));
      const row = at(t - age);
      svg += `<path d="M${px} 6 V178" stroke="#c5d0de" stroke-dasharray="4 3"/>`;
      tooltip.textContent =
        age + "s ago · " + row[2] + " running · " + row[1] + " pending";
      tooltip.style.left =
        Math.max(0, Math.min(width - tooltip.offsetWidth, px + 8)) + "px";
    }
    plot.innerHTML = svg;
    el("mode").textContent = paused ? "PAUSED REPLAY" : "AUTO REPLAY";
    el("freeze").textContent = paused ? "Resume" : "Pause";
  }
  el("freeze").onclick = () => {
    elapsed = now();
    start = performance.now() - elapsed * 1000;
    paused = !paused;
    render();
  };
  el("restart").onclick = () => {
    start = performance.now();
    paused = false;
    render();
  };
  el("window").onchange = render;
  for (const key of channels) {
    const btn = el("show-" + key);
    btn.onclick = () => {
      const enabled = btn.getAttribute("aria-pressed") === "true";
      btn.setAttribute("aria-pressed", String(!enabled));
      if (enabled)
        el("show-" + channels.find((c) => c !== key)).setAttribute(
          "aria-pressed",
          "true",
        );
      render();
    };
  }
  plot.onpointermove = (e) => {
    pointer = e.clientX - plot.getBoundingClientRect().left;
    render();
  };
  plot.onpointerleave = () => {
    pointer = null;
    render();
  };
  new ResizeObserver(() => {
    if (at) render();
  }).observe(plot);
  setInterval(() => {
    if (at && !paused && !document.hidden) render();
  }, 1000);
  return {
    load(rows) {
      // Two cycles provide the alternating scrape offsets of the 2s sampler.
      const source =
        rows ||
        recordedMetrics.map(([phase, p, r, total], i) => [i * 2, p, r, total]);
      at = series(
        source,
        rows ? rows.at(-1)[0] + 2 : recordedMetrics.length * 2,
      );
      max = Math.max(3, ...source.map((r) => r[3]));
      paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      elapsed = rows ? 0 : 32;
      start = performance.now() - elapsed * 1000;
      el("monitor-title").textContent = rows
        ? "Runner capacity · Local capture"
        : "Runner capacity · Grafana replay";
      el("origin").textContent = rows
        ? "Local samples · Looping in your browser"
        : "Recorded Prometheus samples · 2s interval · 105s loop";
      render();
    },
  };
}
const monitor = typeof module === "undefined" ? createMonitor() : null;
if (typeof module !== "undefined") module.exports = { series };
