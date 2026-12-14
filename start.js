(async () => {
  const workers = navigator.serviceWorker;
  await workers.register("./worker.js", {scope:"./"});
  await workers.ready;
  if (!workers.controller) {
    await new Promise(resolve => workers.addEventListener("controllerchange",resolve,{once:true}));
  }
  const boot = document.createElement("script");
  boot.id = "sap-ui-bootstrap";
  boot.src = "https://ui5.sap.com/1.151.1/resources/sap-ui-core.js";
  for (const [key,value] of Object.entries({
    "xx-componentPreload":"off","flexibilityServices":"[]","theme":"sap_horizon","resource-roots":JSON.stringify({"itam.itamworkspace":"./"}),
    "on-init":"module:sap/ui/core/ComponentSupport","compat-version":"edge","async":"true","frame-options":"trusted"
  })) boot.setAttribute("data-sap-ui-"+key,value);
  document.head.appendChild(boot);
})().catch(() => {
  document.getElementById("content").textContent = "The local demo needs service workers. Enable them and reload.";
});
