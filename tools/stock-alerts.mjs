// Alertas de stock baixo (corre no GitHub Actions — ver .github/workflows/stock-alerts.yml).
// Lê as rações (feeds) e os utilizadores com alertas ligados e envia um email quando uma ração
// passa a estar com stock baixo (stockKg <= minKg). Guarda o estado em config/stockAlerts para
// não repetir o aviso enquanto a ração continuar baixa.
import admin from "firebase-admin";
import nodemailer from "nodemailer";

// enquanto os segredos não estiverem configurados, termina sem erro (para não gerar avisos de falha de hora a hora)
const need = (k) => { const v = process.env[k]; if (!v) { console.log("Alertas ainda não configurados: falta o segredo " + k + "."); process.exit(0); } return v; };
const sa = JSON.parse(need("FIREBASE_SA"));
const GUSER = need("GMAIL_USER"), GPASS = need("GMAIL_APP_PASSWORD").replace(/\s+/g, "");
const TEST = String(process.env.TESTE) === "true";
const APP = "https://projectsdiogo-rgb.github.io/myworkguru/";

admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
const kg = (v) => (Math.round((+v || 0) * 10) / 10).toLocaleString("pt-PT") + " kg";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const isLow = (f) => f.minKg > 0 && (+f.stockKg || 0) <= f.minKg;

const feeds = (await db.collection("feeds").get()).docs.map((d) => ({ id: d.id, ...d.data() })).filter((f) => f.name);
const users = (await db.collection("users").get()).docs.map((d) => d.data())
  .filter((u) => u.alerts && u.email && ["editor", "admin"].includes(u.role));
const stRef = db.doc("config/stockAlerts");
const st = (await stRef.get()).data() || {};
const prev = st.low || {};

const low = feeds.filter(isLow);
const fresh = low.filter((f) => !prev[f.id]);
const now = new Date().toISOString();
const next = {}; low.forEach((f) => { next[f.id] = prev[f.id] || now; });

console.log(`Rações: ${feeds.length} · em baixo: ${low.length} · novas: ${fresh.length} · destinatários: ${users.length}`);

const send = fresh.length || TEST;
let sent = false;
if (send && !users.length) console.log("Ninguém tem 'Recebe alertas por email' ligado na Equipa — nada enviado.");
if (send && users.length) {
  const list = TEST && !fresh.length ? low : fresh;
  const subject = TEST ? "Teste — alertas de stock MyWorkGuru" + (low.length ? ` (${low.length} em baixo)` : "")
    : "⚠ Stock baixo: " + fresh.map((f) => `${f.name} (${kg(f.stockKg)})`).join(", ");
  const row = (f) => `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee"><b>${esc(f.name)}</b></td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">${kg(f.stockKg)}</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right;color:#888">mín. ${kg(f.minKg)}</td></tr>`;
  const others = low.filter((f) => !list.includes(f));
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">
    <p>${TEST ? "Este é um email de <b>teste</b> dos alertas de stock." : "As seguintes rações ficaram com <b>stock baixo</b>:"}</p>
    ${list.length ? `<table style="border-collapse:collapse">${list.map(row).join("")}</table>` : "<p>Neste momento nenhuma ração está abaixo do mínimo.</p>"}
    ${others.length ? `<p style="margin-top:14px;color:#666">Também continuam em baixo: ${others.map((f) => esc(f.name) + " (" + kg(f.stockKg) + ")").join(", ")}.</p>` : ""}
    <p style="margin-top:16px"><a href="${APP}">Abrir a MyWorkGuru</a> · Stock de rações</p>
    <p style="color:#999;font-size:12px">Recebe este email porque tem "Recebe alertas por email" ligado na Equipa da MyWorkGuru.</p></div>`;
  const text = (TEST ? "Teste dos alertas de stock.\n" : "Stock baixo:\n") + list.map((f) => `- ${f.name}: ${kg(f.stockKg)} (mín. ${kg(f.minKg)})`).join("\n") + "\n\n" + APP;
  const tr = nodemailer.createTransport({ service: "gmail", auth: { user: GUSER, pass: GPASS } });
  await tr.sendMail({ from: `"MyWorkGuru" <${GUSER}>`, to: users.map((u) => u.email).join(", "), subject, html, text });
  sent = true;
  console.log("Email enviado a " + users.length + " pessoa(s).");
}
// só guarda o estado depois de enviar (se o envio falhar, tenta outra vez na próxima hora)
if (!fresh.length || sent) await stRef.set({ low: next, checkedAt: now }, { merge: false });
process.exit(0);
