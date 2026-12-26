export async function exportMapPng(options: {
  title: string;
  subtitle: string;
  legend: { label: string; color: string }[];
  citation: string;
}) {
  const source = document.querySelector(".maplibregl-canvas") as HTMLCanvasElement | null;
  if (!source) throw new Error("Map canvas is not ready");
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the map");
  ctx.fillStyle = "#f6f0e4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 90, canvas.width, 820);
  ctx.fillStyle = "#1b1712";
  ctx.font = "600 36px Palatino, serif";
  ctx.fillText(options.title || "Historical Earth Archive", 36, 52);
  ctx.font = "18px sans-serif";
  ctx.fillText(options.subtitle || "", 36, 78);
  options.legend.forEach((item, index) => {
    const y = 940;
    const x = 36 + index * 180;
    ctx.fillStyle = item.color;
    ctx.fillRect(x, y - 14, 18, 18);
    ctx.fillStyle = "#1b1712";
    ctx.fillText(item.label, x + 26, y);
  });
  ctx.font = "14px sans-serif";
  ctx.fillStyle = "#4a4338";
  ctx.fillText(options.citation, 36, 980);
  ctx.fillText("historical-earth-archive.apps.grok.bot", 1180, 980);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG export failed");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${(options.title || "map").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
  link.click();
  URL.revokeObjectURL(url);
}
