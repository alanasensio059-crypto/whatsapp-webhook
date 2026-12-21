// Webhook minimo de WhatsApp Cloud API (sin dependencias).
const http = require("http");

const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

if (!VERIFY_TOKEN) {
  console.error("Falta la variable de entorno VERIFY_TOKEN");
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end("ok");
  }

  if (url.pathname !== "/webhook") {
    res.writeHead(404);
    return res.end();
  }

  // Verificacion: Meta hace un GET al guardar el webhook.
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end(challenge);
    }
    res.writeHead(403);
    return res.end();
  }

  // Mensajes entrantes: Meta hace un POST con JSON.
  if (req.method === "POST") {
    let body = "";
    req.on("data", (c) => {
      body += c;
      if (body.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      // Responder 200 rapido, si no Meta reintenta.
      res.writeHead(200);
      res.end("EVENT_RECEIVED");
      try {
        const data = JSON.parse(body);
        for (const entry of data.entry || []) {
          for (const change of entry.changes || []) {
            for (const m of change.value?.messages || []) {
              console.log("Mensaje de", m.from, "tipo", m.type, m.text?.body || "");
              // Aca va la logica del bot (responder, guardar, etc.).
            }
          }
        }
      } catch (e) {
        console.error("JSON invalido", e.message);
      }
    });
    return;
  }

  res.writeHead(405);
  res.end();
});

server.listen(PORT, () => console.log("Webhook escuchando en puerto", PORT));
