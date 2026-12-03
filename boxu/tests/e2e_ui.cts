// Own isolated Electron only; requires its explicit loopback debugging port.
type CdpResult = {
  exceptionDetails?: unknown;
  result?: { value?: unknown };
  data?: string;
};
type CdpEnvelope = { id?: number; error?: unknown; result?: CdpResult };
(async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const [work, action, value] = process.argv.slice(2);
  if (!work || !path.isAbsolute(work))
    throw Error("Absolute isolated work directory required");
  const port = Number(process.env.R3_CDP_PORT || 9438);
  const tabs = (await (
    await fetch(`http://127.0.0.1:${port}/json`)
  ).json()) as Array<{
    type: string;
    url: string;
    webSocketDebuggerUrl: string;
  }>;
  const target = tabs.find(
    (t) => t.type === "page" && t.url.startsWith("file://" + work + "/app/"),
  );
  if (!target) throw Error("No matching isolated app page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise<void>((r) =>
    ws.addEventListener("open", () => r(), { once: true }),
  );
  let seq = 0;
  const pending = new Map<
    number,
    { resolve: (value: CdpResult) => void; reject: (reason: unknown) => void }
  >();
  ws.addEventListener("message", (event) => {
    if (typeof event.data !== "string")
      throw Error("Unexpected binary CDP message");
    const m = JSON.parse(event.data) as CdpEnvelope;
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (p) m.error ? p.reject(m.error) : p.resolve(m.result || {});
    }
  });
  const call = (
    method: string,
    params: Record<string, unknown> = {},
  ): Promise<CdpResult> =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression: string): Promise<unknown> => {
    const r = await call("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  };
  await call("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  if (action === "inspect")
    console.log(await evaluate("document.body.innerText"));
  if (action === "eval")
    console.log(
      JSON.stringify(await evaluate(fs.readFileSync(value, "utf8")), null, 2),
    );
  if (action === "submit") {
    await evaluate(
      `(()=>{ const t=[...document.querySelectorAll('.chat-input')].find(e=>e.offsetWidth);if(!t)throw Error('missing visible input');t.focus()})()`,
    );
    await call("Input.insertText", { text: value });
    console.log(
      await evaluate(
        `(()=>{const b=[...document.querySelectorAll('.chat-send-btn')].find(e=>e.offsetWidth);if(!b||b.disabled)throw Error('Send disabled');b.click();return 'submitted through original ChatInput'})()`,
      ),
    );
  }
  if (action === "shot") {
    await evaluate(
      `(()=>{let b=document.querySelector('#r3-fixture-label');if(!b){b=document.createElement('div');b.id='r3-fixture-label';b.style.cssText='position:fixed;bottom:28px;right:24px;z-index:99999;background:#3b2b11;color:#ffe2a1;padding:6px 12px;font:13px sans-serif;pointer-events:none';b.textContent='假模型，验证的是接线，不是分析质量';document.body.append(b)}})()`,
    );
    await call("Page.bringToFront");
    const r = await call("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
    });
    if (!r.data) throw Error("Screenshot missing");
    fs.writeFileSync(value, Buffer.from(r.data, "base64"));
    console.log(value);
  }
  ws.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
