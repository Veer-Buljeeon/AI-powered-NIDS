/* AlertFeedRenderer - the live, newest-first alert log (zone 4, the centrepiece).
   Subscribes to WebSocketClient. Log-style rows: timestamp first, then the plain
   colour-coded dot (per the brief), severity, class, source->dest and confidence,
   all monospace so columns align. Keeps the most recent `max` alerts. */
class AlertFeedRenderer {
  constructor(containerEl, { max = 15 } = {}) {
    this.el = containerEl;
    this.max = max;
    this.alerts = [];
  }

  _row(a) {
    const colour = severityColor(a.severity).dot;
    const time = a.timestamp
      ? new Date(a.timestamp).toLocaleTimeString([], { hour12: false })
      : "--:--:--";
    const conf = a.confidence != null ? (a.confidence * 100).toFixed(1) + "%" : "";
    const src = cleanLabel(a.sourceIp) || "—";
    const dst = a.destinationPort == null ? "—" : a.destinationPort;
    const row = document.createElement("div");
    row.className = "feed-row";
    row.innerHTML =
      `<span class="feed-time">${time}</span>` +
      `<span class="sev-dot" style="color:${colour}">●</span>` +
      `<span class="feed-sev">${cleanLabel(a.severity)}</span>` +
      `<span class="feed-class">${cleanLabel(a.classLabel)}</span>` +
      `<span class="feed-src">${src}:${dst}</span>` +
      `<span class="feed-conf">${conf}</span>`;
    return row;
  }

  add(alert) {
    this.alerts.unshift(alert);
    if (this.alerts.length > this.max) this.alerts.pop();
    this.render();
  }

  seed(alerts) {
    this.alerts = (alerts || []).slice(0, this.max);
    this.render();
  }

  render() {
    if (!this.alerts.length) {
      this.el.innerHTML = '<div class="empty">— awaiting traffic —</div>';
      return;
    }
    this.el.innerHTML = "";
    this.alerts.forEach((a) => this.el.appendChild(this._row(a)));
  }
}
