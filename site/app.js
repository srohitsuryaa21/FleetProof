"use strict";
function validate(rows) {
  if (
    !Array.isArray(rows) ||
    rows.length < 2 ||
    rows.length > 5000 ||
    rows.some(
      (r, i) =>
        !Array.isArray(r) ||
        r.length !== 4 ||
        !Number.isFinite(r[0]) ||
        r[0] < 0 ||
        r[0] > 86400 ||
        (i && r[0] <= rows[i - 1][0]) ||
        r.slice(1).some((x) => !Number.isInteger(x) || x < 0 || x > 10000) ||
        r[1] + r[2] > r[3],
    )
  )
    throw Error(
      "Expected increasing [seconds, pending, running, total] samples.",
    );
  return rows;
}

function stats(rows) {
  const first = rows.find((r) => r[2] > 0);
  const peak = Math.max(...rows.map((r) => r[2]));
  const idle = rows.at(-1)[3] === 0 && rows[0][3] === 0 && peak > 0;
  return { peak, first: first?.[0], idle };
}

if (typeof module !== "undefined") module.exports = { validate, stats };
else {
  const $ = (id) => document.getElementById(id);
  let rows, timer;
  function stop() {
    clearInterval(timer);
    timer = null;
    $("play").textContent = "Replay";
  }
  function draw() {
    const i = Number($("cursor").value);
    const [t, p, r, total] = rows[i];
    const duration = rows.at(-1)[0];
    const max = Math.max(3, ...rows.map((x) => x[3]));
    const x = (s) => 62 + (850 * s) / duration;
    const y = (v) => 188 - (156 * v) / max;
    let svg = "";
    for (let k = 0; k <= 3; k++) {
      const v = Math.round((max * k) / 3);
      const s = (duration * k) / 3;
      svg += `<path d="M62 ${y(v)}H912" stroke="#dbe5ee"/><text x="50" text-anchor="end" y="${y(v) + 5}">${v}</text>
        <text x="${x(s)}" y="220" text-anchor="middle">${Math.round(s)}s</text>`;
    }
    for (const [j, color] of [
      [1, "#da8611"],
      [2, "#048574"],
    ]) {
      const path =
        "M62 " +
        y(rows[0][j]) +
        rows
          .slice(1, i + 1)
          .map((a) => " H" + x(a[0]) + " V" + y(a[j]))
          .join("");
      svg += `<path d="${path} V188 H62Z" fill="${color}" opacity=".10"/>
        <path d="${path}" stroke="${color}" stroke-width="4" fill="none"/>
        <circle cx="${x(t)}" cy="${y(rows[i][j])}" r="5" fill="${color}"/>`;
    }
    $("plot").innerHTML =
      svg +
      `<path d="M${x(t)} 15V190" stroke="#264669" stroke-dasharray="4 4"/>`;
    $("time").textContent = t.toFixed(1) + " s";
    $("status").textContent =
      "Sample " +
      (i + 1) +
      " of " +
      rows.length +
      " · " +
      r +
      " running · " +
      p +
      " pending · " +
      total +
      " total";
  }
  function load(data) {
    rows = validate(data);
    monitor.load(data === sample ? null : rows);
    stop();
    const { peak, first, idle } = stats(rows);
    $("source").textContent =
      data === sample ? "RECORDED LAB RUN" : "LOCAL CAPTURE";
    $("description").hidden = data !== sample;
    $("error").textContent = "";
    $("cards").innerHTML = [
      ["Peak running", peak],
      ["First running", first == null ? "—" : first + " s"],
      ["Final pod count", rows.at(-1)[3]],
      ["Scale cycle", idle ? "Complete" : "Unconfirmed"],
    ]
      .map(([k, v]) => "<div>" + k + "<strong>" + v + "</strong></div>")
      .join("");
    document.querySelector("tbody").innerHTML = rows
      .map((r) => "<tr><td>" + r.join("</td><td>") + "</td></tr>")
      .join("");
    $("cursor").max = rows.length - 1;
    $("cursor").value = rows.length - 1;
    draw();
  }
  $("cursor").oninput = () => {
    stop();
    draw();
  };
  $("reset").onclick = () => load(sample);
  $("file").onchange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 500000) throw Error("Limit 500 KB");
      load(JSON.parse(await file.text()));
    } catch (e) {
      $("error").textContent = "Could not import. " + e.message;
    }
    event.target.value = "";
  };
  $("play").onclick = () => {
    if (timer) return stop();
    const input = $("cursor");
    if (input.value === input.max) input.value = 0;
    draw();
    $("play").textContent = "Pause";
    timer = setInterval(
      () => {
        input.stepUp();
        draw();
        if (input.value === input.max) stop();
      },
      Math.max(60, 6000 / rows.length),
    );
  };
  load(sample);
}
