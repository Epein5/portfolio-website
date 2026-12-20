export type Stops = [number, string][];
const colors = (grad: CanvasGradient, pairs: Stops) => {
  for (const [stop, color] of pairs) grad.addColorStop(stop, color);
  return grad;
};

export function drawing(ctx: CanvasRenderingContext2D) {
  const linear = (x: number, y: number, x1: number, y1: number, list: Stops) =>
    colors(ctx.createLinearGradient(x, y, x1, y1), list);
  function oval(x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
    if (rx <= 0 || ry <= 0) return;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function shadow(x: number, y: number, rx: number, ry: number, amount: number, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(rx, ry);
    ctx.globalAlpha *= amount;
    const g = colors(ctx.createRadialGradient(0, 0, 0, 0, 0, 1), [
      [0, "#00040c"],
      [0.42, "#00040ca8"],
      [0.72, "#00040c42"],
      [1, "#00040c00"],
    ]);
    oval(0, 0, 1, 1, g);
    ctx.restore();
  }

  return { linear, oval, shadow };
}
