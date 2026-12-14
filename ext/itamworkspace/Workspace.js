sap.ui.define(
  ["sap/ui/core/Theming", "sap/m/MessageBox", "sap/m/MessageToast", "sap/ui/util/Storage"],
  function (Theming, MessageBox, Toast, Storage) {
    "use strict";
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const defaults = { theme: "system", stars: [], recent: [], expanded: true };
    const key = "itam.workspace.v2";
    let prefs, storage;
    try {
      storage = new Storage(Storage.Type.local, "itam");
      prefs = { ...defaults, ...storage.get(key) };
    } catch {
      prefs = { ...defaults };
    }
    function save() {
      try {
        if (!storage?.put(key, prefs)) {
          throw new Error("Storage unavailable");
        }
      } catch {
        Toast.show("Preferences are available for this session only.");
      }
    }
    function apply() {
      const dark = prefs.theme === "dark" || (prefs.theme === "system" && media.matches);
      const theme = dark ? "sap_horizon_dark" : "sap_horizon";
      if (Theming.getTheme() !== theme && !Theming.getTheme().includes("hc")) {
        Theming.setTheme(theme);
      }
    }
    function remember(id) {
      if (!id) {
        return;
      }
      prefs.recent = [id, ...prefs.recent.filter((x) => x !== id)].slice(0, 8);
      save();
    }
    function favorite(id, update) {
      if (!id) {
        return;
      }
      function change() {
        prefs.stars = prefs.stars.includes(id) ? prefs.stars.filter((x) => x !== id) : [...prefs.stars, id];
        save();
        update();
      }
      if (prefs.stars.includes(id)) {
        MessageBox.confirm("Remove this device from favorites?", {
          onClose: (a) => {
            if (a === MessageBox.Action.OK) {
              change();
            }
          }
        });
      } else {
        change();
      }
    }
    async function read(model, entity, select, filter = "") {
      const binding = model.bindList("/" + entity, null, null, null, {
        $filter: "IsActiveEntity eq true" + filter,
        $select: select,
        $$groupId: "$direct"
      });
      try {
        const result = [];
        while (true) {
          const batch = await binding.requestContexts(result.length, 200);
          result.push(...batch.map((c) => c.getObject()));
          if (!batch.length || (binding.isLengthFinal() && result.length >= binding.getLength())) {
            return result;
          }
        }
      } finally {
        binding.destroy();
      }
    }
    function detail(routing, row) {
      const asset = !!row.AssetUUID;
      const field = asset ? "AssetUUID" : "EmployeeUUID";
      routing.navigateToRoute(asset ? "AssetsObjectPage" : "ITAMEmployeeObject", {
        key: field + "=" + row[field] + ",IsActiveEntity=true"
      });
    }
    return { refreshPages: new Map(), prefs, save, apply, media, read, detail, remember, favorite };
  }
);
