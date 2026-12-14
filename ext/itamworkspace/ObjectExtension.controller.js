sap.ui.define(
  ["sap/ui/core/mvc/ControllerExtension", "sap/ui/model/json/JSONModel", "./Workspace"],
  function (ControllerExtension, JSONModel, W) {
    "use strict";
    return ControllerExtension.extend("itam.itamworkspace.ext.itamworkspace.ObjectExtension", {
      override: {
        onInit: function () {
          this.base.getView().setModel(new JSONModel({ rows: [] }), "devices");
        },
        routing: {
          onAfterBinding: function (ctx) {
            this.current = ctx;
            if (ctx) {
              this.loadDevices(ctx);
            }
          }
        }
      },
      loadDevices: async function (ctx) {
        const vm = this.base.getView().getModel("devices");
        vm.setData({ rows: [], busy: true, empty: "No current assignments" });
        try {
          if (!(await ctx.requestProperty("IsActiveEntity"))) {
            return;
          }
          if (ctx.getPath().startsWith("/Assets(")) {
            W.remember(await ctx.requestProperty("AssetUUID"));
            return;
          }
          const id = await ctx.requestProperty("EmployeeUUID");
          const assignments = await W.read(
            ctx.getModel(),
            "Assignments",
            "AssetUUID,AssignmentStatus",
            " and EmployeeUUID eq " + id + " and AssignmentStatus eq 'A'"
          );
          const ids = [
            ...new Set(
              assignments.filter((a) => a.AssignmentStatus === "A").map((a) => a.AssetUUID)
            )
          ];
          const rows = [];
          for (let i = 0; i < ids.length; i += 25) {
            const condition = ids
              .slice(i, i + 25)
              .map((v) => "AssetUUID eq " + v)
              .join(" or ");
            rows.push(
              ...(await W.read(
                ctx.getModel(),
                "Assets",
                "AssetUUID,AssetTag,Model,DeviceType,OperatingSystem,OSVersion,WarrantyEnd,ComplianceStatus,ComplianceStatusText",
                " and (" + condition + ")"
              ))
            );
          }
          if (this.current === ctx) {
            vm.setSizeLimit(Math.max(rows.length, 100));
            vm.setProperty("/rows", rows);
          }
        } catch {
          if (this.current === ctx) {
            vm.setProperty("/empty", "Assignments unavailable. Reopen this employee to retry.");
          }
        } finally {
          if (this.current === ctx) {
            vm.setProperty("/busy", false);
          }
        }
      },
      onDevice: function (e) {
        W.detail(this.base.getExtensionAPI().routing, e.getSource().getBindingContext("devices").getObject());
      }
    });
  }
);
