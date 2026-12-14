sap.ui.define(
  ["sap/fe/core/PageController", "sap/ui/model/json/JSONModel", "./Workspace", "./Navigation"],
  function (PageController, JSONModel, W, Navigation) {
    "use strict";
    const states = {
      C: ["Compliant", "Success"],
      W: ["Warning", "Warning"],
      X: ["Critical", "Error"],
      U: ["Not checked", "None"]
    };
    // Preserve RAP sub-millisecond precision even when the OData offset varies.
    function creationKey(value) {
      if (!value) {
        return "";
      }
      const fraction = value.match(/\.(\d+)/)?.[1] || "";
      return new Date(value).toISOString().slice(0, 19) + fraction.padEnd(12, "0");
    }
    function isNewer(check, previous) {
      if (check.CheckDate !== previous.CheckDate) {
        return (check.CheckDate || "") > (previous.CheckDate || "");
      }
      const created = creationKey(check.CreatedAt);
      const prior = creationKey(previous.CreatedAt);
      return created !== prior
        ? created > prior
        : (check.CheckUUID || "").toLowerCase() > (previous.CheckUUID || "").toLowerCase();
    }
    function day(d) {
      return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
      ].join("-");
    }
    function shortDate(value) {
      return new Date(value + "T12:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    }
    return PageController.extend("itam.itamworkspace.ext.itamworkspace.Home", {
      onInit: function () {
        PageController.prototype.onInit.apply(this, arguments);
        const view = this.getView();
        const compliance = view.getViewName().endsWith(".Compliance");
        this.vm = new JSONModel({
          compliance,
          page: compliance ? "Compliance" : "Home",
          heading: compliance ? "Control coverage" : "Fleet operations",
          expanded: W.prefs.expanded,
          filtered: false,
          busy: false,
          error: ""
        });

        view.setModel(this.vm, "w");
        this.pageRoute = compliance ? "Compliance" : "ITAMHome";
        W.refreshPages.set(this.pageRoute, () => this.onRefresh());
        view.attachModelContextChange(() => {
          if (!this.started && view.getModel()) {
            this.onRefresh();
          }
        });
        if (view.getModel()) {
          this.onRefresh();
        }
      },
      onHome: function () {
        this.routing.navigateToRoute("ITAMHome", {});
      },
      onCompliance: function () {
        this.routing.navigateToRoute("Compliance", {});
      },
      onAssets: function () {
        this.routing.navigateToRoute("AssetsList", {});
      },
      onEmployees: function () {
        this.routing.navigateToRoute("ITAMEmployees", {});
      },
      onMenu: function () {
        Navigation.menu(this.routing, this.vm.getProperty("/page"), null, (q) => {
          this.byId("global").setValue(q);
          this.show("search", q);
          this.byId("workspacePage").scrollTo(0, 0);
        });
      },
      onExpand: function (e) {
        W.prefs.expanded = e.getParameter("expand");
        W.save();
      },
      onOpen: function (e) {
        W.detail(this.routing, e.getSource().getBindingContext("w").getObject());
      },
      onStar: function (e) {
        const row = e.getSource().getBindingContext("w").getObject();
        e.getSource().setPressed(W.prefs.stars.includes(row.AssetUUID));
        W.favorite(row.AssetUUID, () => this.update());
      },
      onChoose: function (e) {
        this.show(e.getParameter("key"));
        this.byId("clearResults").focus();
      },
      onDevice: function (e) {
        const row = this.byUUID.get(e.getParameter("id"));
        if (row) {
          W.detail(this.routing, row);
        }
      },
      onSearch: function (e) {
        const q = e.getSource().getValue().trim();
        if (q) {
          this.show("search", q);
        } else {
          this.onClear();
        }
      },
      onClear: function () {
        this.byId("global").setValue("");
        this.filter = null;
        this.vm.setProperty("/filtered", false);
        this.byId("global").focus();
      },
      show: function (key, q = "") {
        if (!this.groups) {
          return;
        }
        if (!q) {
          this.byId("global").setValue("");
        }
        this.filter = [key, q];
        const [title, rows] =
          key === "search"
            ? ["Search results", this.all.filter((r) => r.search.includes(q.toLocaleLowerCase()))]
            : this.groups[key];
        this.vm.setProperty("/results", rows);
        this.vm.setProperty("/filterTitle", title + " (" + rows.length + ")");
        this.vm.setProperty("/filtered", true);
        if (!q) {
          this.byId("workspacePage").scrollTo(0, 0);
        }
      },
      update: function () {
        const vm = this.vm;
        for (const row of this.assets) {
          row.star = W.prefs.stars.includes(row.AssetUUID);
        }
        for (const [name, ids] of [
          ["favorites", W.prefs.stars],
          ["recent", W.prefs.recent]
        ]) {
          vm.setProperty("/" + name, ids.map((id) => this.byUUID.get(id)).filter(Boolean));
        }
        if (this.filter) {
          this.show(...this.filter);
        }
        vm.refresh(true);
      },
      onRefresh: async function () {
        const model = this.getView().getModel(),
          vm = this.vm;
        if (!model || vm.getProperty("/busy")) {
          return;
        }
        this.started = true;
        vm.setProperty("/busy", true);
        vm.setProperty("/error", "");
        try {
          const [assets, people, history] = await window.Promise.all([
            W.read(
              model,
              "Assets",
              "AssetUUID,AssetTag,Manufacturer,Model,OperatingSystem,OSVersion,SerialNumber,DeviceType,AssetStatus,ComplianceStatus,WarrantyEnd"
            ),
            W.read(
              model,
              "Employees",
              "EmployeeUUID,EmployeeID,FirstName,LastName,Department,Location,Active"
            ),
            W.read(
              model,
              "ComplianceChecks",
              "AssetUUID,CheckDate,NextCheckDate,CreatedAt,CheckUUID,ComplianceScore,EncryptionEnabled,OSUpToDate,AntivirusActive,FirewallActive,ScreenLockEnabled"
            ).catch(() => null)
          ]);
          if (!this.vm) {
            return;
          }
          this.populate(assets, people, history);
          this.update();
          if (W.query && !vm.getProperty("/compliance")) {
            this.byId("global").setValue(W.query);
            this.show("search", W.query);
            this.byId("workspacePage").scrollTo(0, 0);
            W.query = "";
          }
        } catch {
          if (this.vm) {
            vm.setProperty(
              "/error",
              "Unable to refresh live records. Check your SAP session and select Refresh. Previous values may be outdated."
            );
          }
        } finally {
          if (this.vm) {
            vm.setProperty("/busy", false);
          }
        }
      },
      populate: function (assets, people, history) {
        const vm = this.vm;
        const now = new Date(),
          end = new Date(now);
        end.setDate(end.getDate() + 30);
        const today = day(now),
          limit = day(end);
        const active = assets.filter((a) => a.AssetStatus !== "R");
        for (const a of assets) {
          a.search = [a.AssetTag, a.Manufacturer, a.Model, a.SerialNumber, a.DeviceType]
            .join(" ")
            .toLocaleLowerCase();
          a.title = a.AssetTag;
          a.description = a.Model;
          [a.info, a.state] = states[a.ComplianceStatus] || ["Unknown", "None"];
        }
        for (const p of people) {
          p.title = [p.EmployeeID, p.FirstName, p.LastName].join(" ");
          p.description = [p.Department, p.Location].filter(Boolean).join(" · ");
          p.search = (p.title + " " + p.description).toLocaleLowerCase();
          p.info = p.Active ? "Active" : "Inactive";
          p.state = p.Active ? "Success" : "None";
        }
        this.assets = assets;
        this.all = [...assets, ...people];
        vm.setSizeLimit(Math.max(100, this.all.length));
        this.byUUID = new Map(assets.map((a) => [a.AssetUUID, a]));
        const warranty = active
          .filter((a) => a.WarrantyEnd >= today && a.WarrantyEnd <= limit)
          .sort((a, b) => a.WarrantyEnd.localeCompare(b.WarrantyEnd));
        const latest = new Map();
        for (const h of history || []) {
          const prev = latest.get(h.AssetUUID);
          if (!prev || isNewer(h, prev)) {
            latest.set(h.AssetUUID, h);
          }
        }
        for (const a of assets) {
          a.latest = latest.get(a.AssetUUID);
          a.overdue = !!a.latest?.NextCheckDate && a.latest.NextCheckDate < today && a.AssetStatus !== "R";
        }
        const checks = active
          .map((a) => ({ ...a, info: latest.get(a.AssetUUID)?.NextCheckDate }))
          .filter((a) => a.info && a.info <= limit)
          .sort((a, b) => a.info.localeCompare(b.info))
          .map((a) => ({ ...a, info: shortDate(a.info), state: a.info < today ? "Error" : "Information" }));
        const groups = (this.groups = {
          all: ["Total assets", assets, "Inventory including retired devices"],
          assigned: ["Assigned", assets.filter((a) => a.AssetStatus === "A"), "In use"],
          issues: [
            "Security issues",
            active.filter((a) => ["X", "W"].includes(a.ComplianceStatus)),
            "Warning or critical",
            "bad"
          ],
          people: ["Employees", people, "Directory"],
          warranty: ["Warranty due", warranty, "Next 30 days", "warn"]
        });
        const bars = Object.entries(states).map(([key, [label, state]]) => {
          const rows = active.filter((a) => a.ComplianceStatus === key);
          groups[key] = [label, rows, "Awaiting review", { X: "bad", W: "warn", C: "good" }[key]];
          const pct = active.length ? Math.round((rows.length * 100) / active.length) : 0;
          return {
            key,
            label,
            state,
            pct,
            count: rows.length,
            value: rows.length + " / " + active.length + " · " + pct + "%"
          };
        });
        const tiles = (
          vm.getProperty("/compliance")
            ? ["all", "issues", "warranty"]
            : ["all", "assigned", "issues", "U", "people", "warranty"]
        ).map((k) => {
          const [title, rows, hint, tone] = groups[k];
          return [k, title, rows.length, ["C", "W", "X"].includes(k) ? "Compliance status" : hint, tone];
        });
        const attention = ["X", "W", "U"].flatMap((k) => groups[k][1]);
        vm.setData(
          {
            tiles,
            bars,
            register: vm.getProperty("/compliance")
              ? [...attention, ...active.filter((a) => !["X", "W", "U"].includes(a.ComplianceStatus))]
              : attention,
            checks,
            warranty: warranty.map((a) => ({ ...a, info: shortDate(a.WarrantyEnd), state: "Warning" })),

            stamp: "Active records only · Updated " + now.toLocaleString(),
            error: history ? "" : "Check schedule unavailable. Refresh to retry."
          },
          true
        );
      },
      onExit: function () {
        W.refreshPages.delete(this.pageRoute);
        this.vm = null;
        PageController.prototype.onExit?.apply(this, arguments);
      }
    });
  }
);
