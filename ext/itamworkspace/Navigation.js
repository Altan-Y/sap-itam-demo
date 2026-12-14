sap.ui.define(
  [
    "./Workspace",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/List",
    "sap/m/StandardListItem",
    "sap/m/Breadcrumbs",
    "sap/m/Link",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/m/SearchField",
    "sap/m/MessageBox",
    "sap/m/Label"
  ],
  function (...modules) {
    const [W, Dialog, Button, List, Row, Breadcrumbs, Link, Select, Item, SearchField, MessageBox, Label] =
      modules;
    function api(ctx) {
      return ctx.getExtensionAPI?.() || ctx;
    }
    function router(ctx) {
      return api(ctx).routing || api(ctx).getRouting();
    }
    function menu(routing, current, context, localSearch) {
      let dialog;
      const go = (route) => {
        dialog.close();
        routing.navigateToRoute(route, {});
      };
      const links = [
        ["ITAMHome", "Home", "home"],
        ["AssetsList", "Assets", "laptop"],
        ["ITAMEmployees", "Employees", "group"],
        ["Compliance", "Compliance", "shield"]
      ];
      const list = new List({
        mode: "SingleSelectMaster",
        itemPress: (e) => go(e.getParameter("listItem").data("route"))
      });
      for (const [route, title, icon] of links) {
        const item = new Row({ type: "Active", title, icon: "sap-icon://" + icon }).data("route", route);
        list.addItem(item);
        if (current === title) {
          list.setSelectedItem(item);
        }
      }
      const crumbs = new Breadcrumbs({
        currentLocationText: context?.getProperty(current === "Assets" ? "AssetTag" : "EmployeeID") || current
      });
      if (current !== "Home") {
        crumbs.addLink(new Link({ text: "Home", press: () => go("ITAMHome") }));
      }
      if (context) {
        crumbs.addLink(
          new Link({ text: current, press: () => go(current === "Assets" ? "AssetsList" : "ITAMEmployees") })
        );
      }
      const theme = new Select({
        width: "100%",
        selectedKey: W.prefs.theme,
        items: ["system", "light", "dark"].map(
          (k) => new Item({ key: k, text: k[0].toUpperCase() + k.slice(1) })
        ),
        change: (e) => {
          W.prefs.theme = e.getSource().getSelectedKey();
          W.save();
          W.apply();
        }
      });
      const search = new SearchField({
        placeholder: "Search devices and employees",
        search: (e) => {
          const q = e.getParameter("query").trim();
          if (q && localSearch) {
            dialog.close();
            localSearch(q);
          } else if (q) {
            W.query = q;
            go("ITAMHome");
          }
        }
      });
      const content = [
        crumbs,
        search,
        list,
        new Label({ text: "Appearance", labelFor: theme }).addStyleClass("sapUiSmallMarginTop"),
        theme
      ];
      const id = current === "Assets" && context?.getProperty("AssetUUID");
      if (id) {
        content.push(
          new Button({
            text: W.prefs.stars.includes(id) ? "Remove favorite" : "Add favorite",
            icon: "sap-icon://favorite",
            press: () => W.favorite(id, () => dialog.close())
          })
        );
      }
      dialog = new Dialog({
        title: "Workspace",
        contentWidth: "24rem",
        content,
        endButton: new Button({ text: "Close", press: () => dialog.close() }),
        afterClose: () => dialog.destroy()
      }).addStyleClass("sapUiContentPadding");
      dialog.open();
    }
    function open(ctx, title, context) {
      try {
        menu(router(ctx), title, context);
      } catch {
        MessageBox.error("Could not open navigation. Use the shell back button.");
      }
    }
    return {
      menu,
      assetMenu: function (c) {
        open(this, "Assets", c?.getProperty ? c : null);
      },
      employeeMenu: function (c) {
        open(this, "Employees", c?.getProperty ? c : null);
      },
      home: function () {
        router(this).navigateToRoute("ITAMHome", {});
      },
      assets: function () {
        router(this).navigateToRoute("AssetsList", {});
      },
      employees: function () {
        router(this).navigateToRoute("ITAMEmployees", {});
      }
    };
  }
);
