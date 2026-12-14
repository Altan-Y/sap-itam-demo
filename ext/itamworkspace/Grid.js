sap.ui.define(["sap/ui/core/Control"], function (Control) {
  "use strict";
  return Control.extend("itam.itamworkspace.ext.itamworkspace.Grid", {
    metadata: {
      defaultAggregation: "items",
      aggregations: { items: { type: "sap.ui.core.Control", multiple: true } }
    },
    renderer: {
      apiVersion: 2,
      render(r, c) {
        r.openStart("div", c).class("itamCards").openEnd();
        c.getItems().forEach((item) => r.renderControl(item));
        r.close("div");
      }
    }
  });
});
