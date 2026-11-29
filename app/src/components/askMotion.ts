// Presentation only: no data, storage or network access. Shared with the static demo.
let askTransferRunning = false;

function waitForAskDock(timeout = 2400): Promise<HTMLElement | null> {
  const start = performance.now();
  return new Promise(resolve => {
    const check = () => {
      const dock = document.querySelector<HTMLElement>("[data-ask-dock]");
      if (dock && dock.getBoundingClientRect().width > 0) resolve(dock);
      else if (performance.now() - start > timeout) resolve(null);
      else requestAnimationFrame(check);
    };
    check();
  });
}

export async function flyAskToComposer(source: HTMLElement, navigate: () => void): Promise<void> {
  if (askTransferRunning) return;
  askTransferRunning = true;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bounds = source.getBoundingClientRect();
  let orb: HTMLDivElement | null = null;
  const originalVisibility = source.style.visibility;
  let navigated = false;
  try {
    document.documentElement.dataset.askTransfer = "true";
    if (!reduced && typeof source.animate === "function") {
      orb = document.createElement("div");
      orb.className = "ask-transfer-orb";
      orb.setAttribute("aria-hidden", "true");
      const glyph = document.createElement("span");
      glyph.className = "ask-transfer-icon";
      const svg = source.querySelector("svg");
      if (svg) glyph.appendChild(svg.cloneNode(true));
      const label = document.createElement("span");
      label.className = "ask-transfer-text";
      label.textContent = "Pregúntale";
      orb.append(glyph, label);
      Object.assign(orb.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px` });
      document.body.appendChild(orb);
      source.style.visibility = "hidden";
      document.documentElement.dataset.askMotionPhase = "compressing";
      label.animate([{ opacity: 1, maxWidth: "110px" }, { opacity: 0, maxWidth: "0px" }], { duration: 200, fill: "forwards" });
      glyph.animate([{ transform: "rotate(0deg) scale(1)" }, { transform: "rotate(100deg) scale(.88)" }], { duration: 240, fill: "forwards" });
      await orb.animate([{ width: `${bounds.width}px`, borderRadius: "16px" }, { width: "44px", borderRadius: "50%" }], { duration: 260, easing: "cubic-bezier(.22,.72,.22,1)", fill: "forwards" }).finished;
      label.remove();
    }

    navigate();
    navigated = true;
    document.documentElement.dataset.askMotionPhase = "routing";
    const dock = await waitForAskDock();
    if (!dock) return;
    // The input stays reachable even if the viewport is short or the mobile keyboard is open.
    dock.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    if (orb) {
      const destination = dock.getBoundingClientRect();
      const dx = destination.left + destination.width / 2 - bounds.left - 22;
      const dy = destination.top + destination.height / 2 - bounds.top - bounds.height / 2;
      document.documentElement.dataset.askMotionPhase = "flying";
      orb.querySelector<HTMLElement>(".ask-transfer-icon")?.animate([{ transform: "rotate(100deg)" }, { transform: "rotate(360deg)" }], { duration: 720, fill: "forwards" });
      await orb.animate([
        { transform: "translate3d(0,0,0) scale(1)", offset: 0 },
        { transform: `translate3d(${dx * .46}px,${dy * .35 - 58}px,0) scale(1.06)`, offset: .48 },
        { transform: `translate3d(${dx}px,${dy}px,0) scale(1)`, offset: 1 },
      ], { duration: 720, easing: "cubic-bezier(.2,.62,.26,1)", fill: "forwards" }).finished;
      orb.remove();
      orb = null;
    }
    document.documentElement.dataset.askMotionPhase = "landed";
    delete document.documentElement.dataset.askTransfer;
    if (!reduced) await dock.animate([{ transform: "translate(-50%,-50%) scale(.8)" }, { transform: "translate(-50%,-50%) scale(1.13)" }, { transform: "translate(-50%,-50%) scale(1)" }], { duration: 310, easing: "ease-out" }).finished;
    // Keyboard focus follows the control, without focusing the text field or dismissing its idle glow.
    dock.focus({ preventScroll: true });
  } catch {
    // An interrupted animation must never prevent navigation or leave a floating control behind.
    if (!navigated) navigate();
  } finally {
    orb?.remove();
    source.style.visibility = originalVisibility;
    delete document.documentElement.dataset.askTransfer;
    delete document.documentElement.dataset.askMotionPhase;
    askTransferRunning = false;
  }
}
