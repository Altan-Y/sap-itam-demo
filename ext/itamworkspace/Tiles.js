sap.ui.define(["sap/ui/core/Control"], function (Control) {
  "use strict";
  return Control.extend("itam.itamworkspace.ext.itamworkspace.Tiles", {
    metadata: {
      properties: { tiles: { type: "object" }, bars: { type: "object" } },
      events: { choose: { parameters: { key: "string" } } }
    },
    renderer: {
      apiVersion: 2,
      render(r, c) {
        const bars = c.getBars() || [];
        const total = bars.reduce((n, b) => n + b.count, 0);
        let start = 0;
        const stops = bars.map(({ count, key }) => {
          const left = start;
          start += total ? (count * 100) / total : 0;
          return "var(--signal-" + key + ") " + left + "% " + start + "%";
        });
        r.openStart("div", c).class("fleetReadout").openEnd();
        r.openStart("div").class("fleetDial").openEnd();
        r.openStart("button")
          .class("fleetRing")
          .attr("type", "button")
          .attr("data-filter", "C")
          .attr("aria-label", "Show compliant assets, " + (bars[0]?.pct || 0) + " percent");
        if (total) {
          r.style("background-image", "conic-gradient(" + stops.join(",") + ")");
        }
        r.openEnd();
        r.openStart("span")
          .openEnd()
          .text(total ? bars[0].pct + "%" : "–")
          .close("span");
        r.openStart("small").openEnd().text("Compliant").close("small").close("button");
        r.openStart("div").class("fleetLegend").openEnd();
        for (const b of bars) {
          r.openStart("button").attr("type", "button").attr("data-filter", b.key).openEnd();
          r.openStart("i")
            .style("background-color", "var(--signal-" + b.key + ")")
            .openEnd()
            .close("i");
          r.openStart("span").openEnd().text(b.label).close("span");
          r.openStart("b").openEnd().text(String(b.count)).close("b");
          r.openStart("small")
            .openEnd()
            .text(b.pct + "%")
            .close("small")
            .close("button");
        }
        r.close("div").close("div");
        r.openStart("div").class("fleetNumbers").openEnd();
        for (const [key, title, count, hint, tone] of c.getTiles() || []) {
          r.openStart("button").attr("type", "button").attr("data-filter", key).attr("title", hint);
          if (tone) {
            r.class(tone);
          }
          r.openEnd().openStart("strong").openEnd().text(String(count)).close("strong");
          r.openStart("span").openEnd().text(title).close("span").close("button");
        }
        r.close("div").close("div");
      }
    },
    onclick(e) {
      const key = e.target.closest("button")?.dataset.filter;
      if (key) {
        this.fireChoose({ key });
      }
    }
  });
});
