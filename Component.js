sap.ui.define(["sap/fe/core/AppComponent", "./ext/itamworkspace/Workspace"], function (Component, W) {
  "use strict";
  return Component.extend("itam.itamworkspace.Component", {
    metadata: { manifest: "json" },
    init: function () {
      const result = Component.prototype.init.apply(this, arguments);
      this.getRouter().attachRouteMatched((event) => {
        W.refreshPages.get(event.getParameter("name"))?.();
      });
      W.apply();
      W.media.addEventListener("change", W.apply);
      return result;
    },
    exit: function () {
      W.media.removeEventListener("change", W.apply);
      if (Component.prototype.exit) {
        Component.prototype.exit.apply(this, arguments);
      }
    }
  });
});
