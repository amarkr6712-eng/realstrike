// Runs person detection away from the game, so aiming and drawing never wait for it.
self.regeneratorRuntime = undefined;
let net = null, seg = null;
const send = (m, t) => self.postMessage(m, t || []);
async function run(img) {
  const inp = tf.tidy(() => tf.browser.fromPixels(img).expandDims(0).toInt()), out = net.execute(inp), d = await out.data();
  inp.dispose(); out.dispose(); return d;
}
// which pixels show a person: anything in front of them (a bed, a door) is left out
async function outline(img) {
  const m = tf.tidy(() => seg.execute(tf.browser.fromPixels(img).toFloat().div(255).expandDims(0)).resizeBilinear([128, 128]).mul(255).toInt()), d = await m.data();
  m.dispose(); return Uint8Array.from(d);
}
self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.model) {
      importScripts('tf.min.js'); await tf.ready();
      if (tf.getBackend() !== 'webgl') throw new Error('no graphics in background');
      const j = m.model; net = await tf.loadGraphModel({ load: async () => ({ modelTopology: j.modelTopology, weightSpecs: j.weightsManifest[0].weights, weightData: m.weights, format: j.format, generatedBy: j.generatedBy, convertedBy: j.convertedBy, signature: j.signature }) });
      await run(new ImageData(320, 256)); send({ ready: true });
    } else if (m.outline) {
      const j = m.outline, t = atob(j.data), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
      seg = await tf.loadGraphModel({ load: async () => ({ modelTopology: j.modelTopology, weightSpecs: j.weightSpecs, weightData: b.buffer, format: j.format, signature: j.signature }) }); await outline(new ImageData(256, 256)); send({ id: m.id, seg: true });
    } else if (m.cut) { const d = await outline(m.cut); m.cut.close(); send({ id: m.id, mask: d }, [d.buffer]);
    } else if (m.frame) { const t = performance.now(), d = await run(m.frame), w = m.frame.width, h = m.frame.height; m.frame.close(); send({ id: m.id, d, w, h, ms: performance.now() - t }, [d.buffer]); }
  } catch (err) { send({ id: m.id, fail: String(err && err.message || err) }); }
};
