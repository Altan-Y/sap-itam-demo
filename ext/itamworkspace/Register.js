sap.ui.define(["sap/ui/core/Control"], function (Control) {
  "use strict";
  const checks = [
    ["EncryptionEnabled", "Encryption"],
    ["OSUpToDate", "Updates"],
    ["AntivirusActive", "Antivirus"],
    ["FirewallActive", "Firewall"],
    ["ScreenLockEnabled", "Lock"]
  ];
  function cell(r, label, value, cls = "") {
    r.openStart("span").class("fleetCell").attr("data-label", label);
    if (cls) {
      r.class(cls);
    }
    r.openEnd()
      .text(String(value ?? "–"))
      .close("span");
  }
  function date(value) {
    return value
      ? new Date(value + "T12:00:00").toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric"
        })
      : "–";
  }
  function entry(r, a, audit) {
    const h = a.latest;
    r.openStart("button")
      .attr("type", "button")
      .attr("data-device", a.AssetUUID)
      .class("fleetLine")
      .openEnd();
    r.openStart("span").class("fleetName").openEnd();
    r.icon(a.DeviceType === "Laptop" ? "sap-icon://laptop" : "sap-icon://desktop-mobile", ["fleetGlyph"], {
      "aria-hidden": "true"
    });
    r.openStart("span").openEnd().openStart("b").openEnd().text(a.AssetTag).close("b");
    r.openStart("small")
      .openEnd()
      .text(a.Model || a.DeviceType)
      .close("small")
      .close("span")
      .close("span");
    cell(r, "Status", a.info, "tone" + a.state);
    if (audit) {
      for (const [field, label] of checks) {
        const flag = h?.[field];
        const description = {true:"Yes", false:"No"}[flag] ?? "Unknown";
        const mark = {true:"\u2713", false:"\u00d7"}[flag] ?? "\u2013";
        r.openStart("span")
          .class("fleetFlag")
          .attr("title", label + ": " + description)
          .attr("aria-label", label + ": " + description);
        if (flag !== undefined) {
          r.class(flag ? "toneSuccess" : "toneError");
        }
        r.openEnd()
          .openStart("small")
          .openEnd()
          .text(label)
          .close("small")
          .text(mark)
          .close("span");
      }
      cell(r, "Checked", date(h?.CheckDate));
    } else {
      cell(r, "Platform", [a.OperatingSystem, a.OSVersion].filter(Boolean).join(" ") || "–");
    }
    cell(r, "Score", h?.ComplianceScore, "fleetScore");
    cell(r, "Next check", date(h?.NextCheckDate), a.overdue ? "toneError" : "fleetDate");
    r.close("button");
  }
  return Control.extend("itam.itamworkspace.ext.itamworkspace.Register", {
    metadata: {
      properties: {
        rows: { type: "object" },
        audit: { type: "boolean" },
        limit: { type: "int", defaultValue: 12 }
      },
      events: { openDevice: { parameters: { id: "string" } } }
    },
    renderer: {
      apiVersion: 2,
      render(r, c) {
        const audit = c.getAudit(),
          rows = c.getRows() || [];
        r.openStart("div", c)
          .class("fleetLedger")
          .class(audit ? "fleetAudit" : "fleetQueue")
          .openEnd();
        if (rows.length) {
          r.openStart("div").class("fleetLine").class("fleetLabels").attr("aria-hidden", "true").openEnd();
          const fields = audit ? [...checks.map((pair) => pair[1]), "Checked"] : ["Platform"];
          for (const label of ["Device", "Status", ...fields, "Score", "Next check"]) {
            r.openStart("span").openEnd().text(label).close("span");
          }
          r.close("div");
          for (const a of rows.slice(0, c.getLimit())) {
            entry(r, a, audit);
          }
          if (rows.length > c.getLimit()) {
            r.openStart("button")
              .attr("type", "button")
              .attr("data-more", "true")
              .class("fleetMore")
              .openEnd()
              .text("Show more devices")
              .close("button");
          }
        } else {
          r.openStart("p")
            .openEnd()
            .text(audit ? "No active records" : "No outstanding issues")
            .close("p");
        }
        r.close("div");
      }
    },
    onclick(e) {
      const target = e.target.closest("button");
      if (target?.dataset.more) {
        this.setLimit(this.getLimit() + 25);
      }
      if (target?.dataset.device) {
        this.fireOpenDevice({ id: target.dataset.device });
      }
    }
  });
});
