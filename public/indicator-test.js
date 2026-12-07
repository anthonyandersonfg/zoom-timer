import { indicatorCapabilities, indicatorTestEnabled } from "./zoom.js";

export function connectIndicatorTest(sdk, config) {
  if (!indicatorTestEnabled) return;

  const panel = document.getElementById("indicator-test");
  const button = document.getElementById("indicator-test-toggle");
  const status = document.getElementById("indicator-test-status");
  panel.hidden = false;

  const missing = indicatorCapabilities.filter((api) => config.unsupportedApis?.includes(api));
  if (missing.length) {
    status.textContent = `Zoom did not enable ${missing.join(", ")} for this app or client.`;
    return;
  }

  let showing = false;
  let ended = false;
  status.textContent = "Turn off Zoom video before starting this test.";
  button.disabled = false;
  sdk.addEventListener("onMeeting", ({ action }) => {
    if (action !== "ended") return;
    ended = true;
    button.disabled = true;
    status.textContent = "Meeting ended.";
  });

  button.addEventListener("click", async () => {
    if (button.disabled || ended) return;
    button.disabled = true;
    try {
      if (showing) {
        await sdk.removeDynamicIndicator();
      } else {
        const { role } = await sdk.getUserContext();
        if (ended) return;
        if (role !== "host") throw new Error("Only the host can start this test.");
        await sdk.setDynamicIndicator({
          timer: { action: "start", direction: "down", start: 120_000, withSound: false },
        });
      }
      if (ended) return;
      showing = !showing;
      button.textContent = showing ? "Remove test indicator" : "Start test indicator";
      status.textContent = showing ? "Zoom accepted the indicator request." : "Test indicator removed.";
    } catch (error) {
      if (!ended) status.textContent = error?.message || "Zoom rejected the indicator request.";
    } finally {
      button.disabled = ended;
    }
  });
}
