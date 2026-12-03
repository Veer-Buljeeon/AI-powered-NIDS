/* ChartManager - Facade over three Chart.js instances:
     1. alerts by severity (doughnut) - uses the severity palette
     2. alerts by class    (horizontal bar) - neutral steel (colour stays
                                               reserved for severity)
     3. alerts over time    (line, per-minute) - restrained accent
   Subscribes to WebSocketClient; counts accumulate from the alert stream
   (seeded from GET /alerts on load). Callers never touch Chart.js directly. */
class ChartManager {
  constructor(ctx) {
    this.sev = {};               // severity -> count
    this.cls = {};               // class label -> count
    this.buckets = new Map();    // minute label -> count
    this.maxBuckets = 15;

    // Console styling applied to every chart, so the charts read as part of the
    // same instrument panel rather than default Chart.js blue.
    const mono = '"SFMono-Regular","SF Mono","Cascadia Code","JetBrains Mono",Consolas,monospace';
    const muted = "#7d8899";
    const grid = "rgba(98,113,138,.14)";
    const steel = "#62718a";
    const accent = "#6f9bc4";
    Chart.defaults.font.family = mono;
    Chart.defaults.font.size = 11;
    Chart.defaults.color = muted;
    Object.assign(Chart.defaults.plugins.tooltip, {
      backgroundColor: "#19202c", borderColor: "#2a3442", borderWidth: 1,
      titleColor: "#e6edf3", bodyColor: "#cbd5e1", padding: 8, cornerRadius: 6, displayColors: false,
    });

    const axis = (opts) => Object.assign({ grid: { color: grid }, border: { display: false }, ticks: { precision: 0 } }, opts);

    this.severityChart = new Chart(ctx.severity, {
      type: "doughnut",
      data: { labels: [], datasets: [{ data: [], backgroundColor: [], borderColor: "#121722", borderWidth: 2 }] },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: "66%",
        plugins: { legend: { position: "bottom", labels: { color: muted, boxWidth: 9, boxHeight: 9, padding: 14, usePointStyle: true, pointStyle: "circle" } } },
      },
    });

    this.classChart = new Chart(ctx.cls, {
      type: "bar",
      data: { labels: [], datasets: [{ label: "alerts", data: [], backgroundColor: steel, hoverBackgroundColor: accent, borderRadius: 3, maxBarThickness: 18 }] },
      options: {
        indexAxis: "y", responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: axis({ beginAtZero: true }), y: { grid: { display: false }, border: { display: false } } },
      },
    });

    this.timeChart = new Chart(ctx.time, {
      type: "line",
      data: { labels: [], datasets: [{ label: "alerts/min", data: [], borderColor: accent, backgroundColor: "rgba(111,155,196,.12)", fill: true, tension: 0.35, pointRadius: 0, borderWidth: 1.5 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkip: true } }, y: axis({ beginAtZero: true }) },
      },
    });
  }

  _bucketLabel(ts) {
    const d = ts ? new Date(ts) : new Date();
    d.setSeconds(0, 0);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  }

  _ingest(a) {
    const sev = (cleanLabel(a.severity) || "UNKNOWN").toUpperCase();
    this.sev[sev] = (this.sev[sev] || 0) + 1;
    const cls = cleanLabel(a.classLabel) || "unknown";
    this.cls[cls] = (this.cls[cls] || 0) + 1;
    const b = this._bucketLabel(a.timestamp);
    this.buckets.set(b, (this.buckets.get(b) || 0) + 1);
    while (this.buckets.size > this.maxBuckets) {
      this.buckets.delete(this.buckets.keys().next().value);
    }
  }

  add(alert) { this._ingest(alert); this.render(); }

  seed(alerts) {
    (alerts || []).slice().reverse().forEach((a) => this._ingest(a));  // oldest first
    this.render();
  }

  render() {
    const sevKeys = Object.keys(this.sev);
    this.severityChart.data.labels = sevKeys;
    this.severityChart.data.datasets[0].data = sevKeys.map((k) => this.sev[k]);
    this.severityChart.data.datasets[0].backgroundColor = sevKeys.map((k) => severityColor(k).dot);
    this.severityChart.update();

    const clsEntries = Object.entries(this.cls).sort((a, b) => b[1] - a[1]);
    this.classChart.data.labels = clsEntries.map((e) => e[0]);
    this.classChart.data.datasets[0].data = clsEntries.map((e) => e[1]);
    this.classChart.update();

    this.timeChart.data.labels = [...this.buckets.keys()];
    this.timeChart.data.datasets[0].data = [...this.buckets.values()];
    this.timeChart.update();
  }
}
