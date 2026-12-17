import {
  WebGLRenderer,
  OrthographicCamera,
  PMREMGenerator,
  SRGBColorSpace,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
export { loadPortrait } from "./models3d";
import { buildModel, type Pose } from "./models3d";

type Client = { paint: (time: number) => void; fail: () => void };
const clients = new Set<Client>();
const camera = new OrthographicCamera(-1.965, 1.965, 1.965, -1.965, 0.1, 12);
camera.position.set(0, 0.987, 5);
camera.lookAt(0, 0, 0);
function create() {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.outputColorSpace = SRGBColorSpace;
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = generator.fromScene(room, 0.04);
  room.dispose();
  generator.dispose();
  renderer.domElement.addEventListener("webglcontextlost", () => {
    for (const c of clients) c.fail();
    clients.clear();
    shared = undefined;
  });
  return { renderer, env };
}
let shared: ReturnType<typeof create> | undefined;
let mounts = 0,
  ticket = 0,
  cleanup = 0;
function run(now: number) {
  ticket = 0;
  for (const c of clients)
    try {
      c.paint(now);
    } catch {
      clients.delete(c);
      c.fail();
    }
  if (clients.size && !document.hidden) ticket = requestAnimationFrame(run);
}
function wake() {
  if (!ticket && !document.hidden) ticket = requestAnimationFrame(run);
}

export function mount(
  canvas: HTMLCanvasElement,
  args: Parameters<typeof buildModel>,
  settings: () => { pose: Pose; paused: boolean },
  fail: () => void,
) {
  const dest = canvas.getContext("2d");
  if (!dest) throw Error("Canvas unavailable");
  const { renderer, env } = (shared ??= create());
  clearTimeout(cleanup);
  const model = buildModel(...args);
  model.scene.environment = env.texture;
  model.scene.environmentIntensity = 0.34;
  mounts++;
  const large = args[2];
  let last = -1,
    clock = 0,
    start = 0,
    pose: Pose | undefined,
    wasPaused = false;
  const client: Client = {
    fail,
    paint(now) {
      const state = settings();
      if (
        last >= 0 &&
        state.pose === pose &&
        state.paused === wasPaused &&
        (state.paused ||
          now - last <
            (clients.size > 2 || navigator.hardwareConcurrency <= 4 ? 31 : 15))
      )
        return;
      if (last >= 0 && !state.paused && !wasPaused)
        clock += Math.min(0.06, (now - last) / 1000);
      last = now;
      wasPaused = state.paused;
      if (pose !== state.pose) {
        pose = state.pose;
        start = clock;
      }
      model.animate(
        clock,
        state.paused ? "still" : pose,
        state.paused ? 10 : clock - start,
      );
      const size = canvas.width;
      if (renderer.domElement.width < size || renderer.domElement.height < size)
        renderer.setSize(size, size, false);
      renderer.setViewport(0, 0, size, size);
      renderer.setScissor(0, 0, size, size);
      renderer.setScissorTest(true);
      renderer.render(model.scene, camera);
      dest.globalCompositeOperation = "copy";
      dest.drawImage(
        renderer.domElement,
        0,
        renderer.domElement.height - size,
        size,
        size,
        0,
        0,
        size,
        size,
      );
      canvas.dataset.ready = "true";
      if (state.paused) clients.delete(client);
    },
  };
  const resize = new ResizeObserver(([entry]) => {
    const w = entry?.contentRect.width ?? 0;
    const size = large
      ? Math.min(1080, Math.max(800, Math.ceil(w * devicePixelRatio)))
      : Math.min(
          512,
          Math.max(128, Math.ceil(w * Math.min(devicePixelRatio + 1, 3))),
        );
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = canvas.height = size;
      last = -1;
    }
    clients.add(client);
    wake();
  });
  resize.observe(canvas);
  const refresh = () => {
    clients.add(client);
    wake();
  };
  document.addEventListener("visibilitychange", wake);
  return {
    refresh,
    dispose() {
      resize.disconnect();
      document.removeEventListener("visibilitychange", wake);
      clients.delete(client);
      model.dispose();
      if (--mounts === 0) {
        cleanup = window.setTimeout(() => {
          if (!mounts && shared?.renderer === renderer) {
            env.dispose();
            renderer.dispose();
            shared = undefined;
          }
        }, 5000);
      }
    },
  };
}
