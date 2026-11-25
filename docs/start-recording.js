const mouseSamples = [];
const startedAt = performance.now();

function recordMouseMove(event) {
  if (event.pointerType !== "mouse") return;

  mouseSamples.push({
    timeMs: Math.round(event.timeStamp - startedAt),
    x: event.clientX,
    y: event.clientY
  });
}

document.addEventListener("pointermove", recordMouseMove, true);