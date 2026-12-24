/** Capa de PDF: desenha a primeira página numa imagem pequena, para a miniatura. Carregado só quando preciso. */
export async function capaDoPdf(arq: Blob, largura = 600): Promise<Blob | null> {
  try {
    const pdfjs = await import("pdfjs-dist");
    const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = worker;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await arq.arrayBuffer()) }).promise;
    const pag = await doc.getPage(1);
    const base = pag.getViewport({ scale: 1 });
    const vp = pag.getViewport({ scale: largura / base.width });
    const c = document.createElement("canvas");
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    await pag.render({ canvasContext: ctx, viewport: vp }).promise;
    doc.destroy();
    return await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82));
  } catch {
    return null;
  }
}
