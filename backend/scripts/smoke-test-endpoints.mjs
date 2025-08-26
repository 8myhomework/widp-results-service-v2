import fs from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:4000";

const sampleBody = {
  language: "English",
  ageRange: "Adult",
  gender: "Female",
  class: "A",
  responseArray: [
    { behaviorArea: "S", value: 33 },
    { behaviorArea: "L", value: 33 },
    { behaviorArea: "R", value: 40 },
  ],
};

function authHeaders() {
  const token = process.env.TEMP_CHECK || process.env.SMOKE_TEMP;
  return token ? { Authorization: `${token}` } : {};
}

async function postJson(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (_) {}
  return { status: res.status, text, json };
}

async function main() {
  const outDir = new URL("../tmp/", import.meta.url);
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch {}

  // Structured
  const structured = await postJson("/api/content/structured", sampleBody);
  fs.writeFileSync(
    new URL("../tmp/structured-response.json", import.meta.url),
    structured.text,
    "utf8"
  );
  console.log(
    "[STRUCTURED]",
    structured.status,
    structured.json ? "OK" : "NON-JSON"
  );
  if (structured.json) {
    const keys = Object.keys(structured.json?.content || {});
    console.log(" structured keys:", keys.join(","));
    console.log(" scores:", structured.json?.scores);
  } else {
    console.log(" structured raw:", structured.text.slice(0, 200));
  }

  // HTML
  const html = await postJson("/api/content/html", sampleBody);
  fs.writeFileSync(
    new URL("../tmp/html-response.json", import.meta.url),
    html.text,
    "utf8"
  );
  console.log("[HTML]", html.status, html.json ? "OK" : "NON-JSON");
  if (html.json) {
    console.log(
      " html content length:",
      Array.isArray(html.json?.content) ? html.json.content.length : "n/a"
    );
    console.log(" scores:", html.json?.scores);
  } else {
    console.log(" html raw:", html.text.slice(0, 200));
  }

  // Questions
  const qRes = await fetch(`${BASE}/api/questions`, { headers: authHeaders() });
  const qText = await qRes.text();
  fs.writeFileSync(
    new URL("../tmp/questions-response.json", import.meta.url),
    qText,
    "utf8"
  );
  console.log(
    "[QUESTIONS]",
    qRes.status,
    qText.slice(0, 120).replace(/\s+/g, " ")
  );
}

main().catch((e) => {
  console.error("Smoke test failed:", e);
  process.exit(1);
});
