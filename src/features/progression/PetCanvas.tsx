import { useEffect, useRef } from "react";
import { useStudioMotionPaused } from "./studioMotion";
import type { CompanionExpression } from "./Companion";
import type { CompanionId } from "./companions";
import type { Look } from "./cosmetics";
import type { Pose } from "./models3d";
import "./pet-canvas.css";

export function PetCanvas({
  id,
  stage = 0,
  look = {},
  expression,
  motion = "idle",
}: {
  id: CompanionId;
  stage?: number;
  look?: Look;
  expression?: CompanionExpression;
  motion?: Pose;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paused = useStudioMotionPaused() || motion === "still";
  const settings = useRef({ pose: motion, paused });
  const refresh = useRef<() => void>(undefined);
  useEffect(() => {
    settings.current = { pose: motion, paused };
    refresh.current?.();
  }, [paused, motion]);
  const config = JSON.stringify(look);
  useEffect(() => {
    const canvas = ref.current;
    if (
      (id !== "orbit" && id !== "ember" && id !== "pflanziska") ||
      !canvas ||
      !window.WebGL2RenderingContext ||
      !window.IntersectionObserver
    )
      return;
    let revision = 0;
    let dispose: (() => void) | undefined;
    const clear = () => {
      revision++;
      dispose?.();
      dispose = undefined;
      refresh.current = undefined;
    };
    const fail = () => {
      delete canvas.dataset.ready;
    };
    const observer = new IntersectionObserver(([entry]) => {
      clear();
      if (!entry?.isIntersecting) return;
      const token = revision;
      const large =
        !!canvas.closest(".studio-character-preview") ||
        canvas.clientWidth >= 200;
      import("./renderPets")
        .then(async ({ mount, loadPortrait }) => {
          const template = await loadPortrait(id);
          if (token !== revision) return;
          const session = mount(
            canvas,
            [template, id, large, stage, JSON.parse(config), expression],
            () => settings.current,
            fail,
          );
          dispose = session.dispose;
          refresh.current = session.refresh;
        })
        .catch(fail);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      clear();
    };
  }, [config, id, stage, expression]);
  return <canvas aria-hidden className="pet-canvas" ref={ref} />;
}
