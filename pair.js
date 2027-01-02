const fs = require('fs');
const path = require('path');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, Browsers, DisconnectReason, fetchLatestBaileysVersion } = require('baileys');

const sessions = new Map();
let cachedVersion = null;

const PAGE = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SHAOZEN BOT | Premium Pairing</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;font-family:'Segoe UI',Arial,sans-serif}
body{min-height:100vh;background:radial-gradient(circle at top,#063b2a,#020617 55%,#000);color:#fff;display:flex;align-items:center;justify-content:center;padding:20px;overflow:hidden}
body:before{content:'';position:fixed;width:500px;height:500px;background:#25d366;filter:blur(180px);opacity:.35;top:-150px;left:-100px;animation:float 6s infinite alternate}
body:after{content:'';position:fixed;width:400px;height:400px;background:#00c6ff;filter:blur(180px);opacity:.25;bottom:-150px;right:-100px;animation:float 7s infinite alternate-reverse}
@keyframes float{to{transform:translate(60px,50px) scale(1.2)}}
.box{position:relative;z-index:2;width:100%;max-width:450px;background:rgba(255,255,255,.07);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.18);border-radius:28px;padding:35px 25px;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,.6)}
.logo{width:95px;height:95px;margin:auto;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:48px;background:linear-gradient(135deg,#25d366,#00c6ff);box-shadow:0 0 35px #25d366;animation:pulse 2s infinite}
@keyframes pulse{50%{transform:scale(1.07);box-shadow:0 0 55px #25d366}}
h1{font-size:34px;margin-top:18px;letter-spacing:2px;background:linear-gradient(90deg,#25d366,#00e5ff,#fff);-webkit-background-clip:text;color:transparent}
.typing-box{min-height:64px;margin:14px 0 6px;font-size:18px;font-weight:800;color:#d9fdd3;display:flex;align-items:center;justify-content:center}
#typing{border-right:3px solid #25d366;padding-right:4px;animation:blink .7s infinite}
@keyframes blink{50%{border-color:transparent}}
.badge{display:inline-block;background:rgba(37,211,102,.15);color:#25d366;border:1px solid #25d366;padding:6px 14px;border-radius:30px;font-size:12px;font-weight:bold;letter-spacing:1px}
p{color:#cbd5e1;font-size:14px;margin:14px 0}
input{width:100%;padding:16px;border-radius:15px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.4);color:#fff;font-size:17px;text-align:center;outline:none}
input:focus{border-color:#25d366;box-shadow:0 0 15px rgba(37,211,102,.6)}
button{width:100%;padding:16px;margin-top:14px;border:0;border-radius:15px;background:linear-gradient(90deg,#25d366,#00b4db);color:#fff;font-size:16px;font-weight:900;letter-spacing:1px;cursor:pointer}
button:disabled{opacity:.6}
#code{display:none;margin-top:20px;padding:18px;border:2px dashed #25d366;border-radius:18px;background:rgba(37,211,102,.08)}
#code span{display:block;font-size:36px;font-weight:900;letter-spacing:5px;color:#25d366}
#session{display:none;margin-top:16px;max-height:130px;overflow:auto;word-break:break-all;background:#020617;border:1px solid #25d366;padding:13px;border-radius:14px;font-size:11px;text-align:left}
#copy{display:none;background:linear-gradient(90deg,#f59e0b,#ef4444)}
.loader{display:none;width:42px;height:42px;border:5px solid rgba(255,255,255,.2);border-top-color:#25d366;border-radius:50%;margin:18px auto;animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.footer{margin-top:22px;font-size:12px;color:#94a3b8}
</style></head><body>
<div class="box">
  <div class="logo">🤖</div><h1>SHAOZEN BOT</h1>
  <div class="typing-box"><span id="typing"></span></div>
  <span class="badge">👑 PREMIUM PAIRING SITE</span>
  <p>Ingiza namba yako ya WhatsApp na code ya nchi upate Pairing Code na Session ID yako.</p>
  <input id="num" type="tel" placeholder="Mfano: 255611836774">
  <button id="btn" onclick="pair()">⚡ PATA PAIRING CODE</button>
  <div class="loader" id="loader"></div>
  <div id="code">PAIRING CODE YAKO<span id="codeText"></span></div>
  <p id="msg"></p><div id="session"></div>
  <button id="copy" onclick="copySession()">📋 COPY SESSION ID</button>
  <div class="footer">© SHAO-MASTER ZONE • POWERED BY KINGSHAO 👑</div>
</div>
<script>
const words = ["WELCOME SHAO-MASTER ZONE ✨😎", "THIS IS SHAOZEN WHATSAPP AUTOMATION", "POWERED BY KINGSHAO"];
let wi = 0, ci = 0, deleting = false;
function type(){
  const word = words[wi];
  document.getElementById('typing').innerText = word.slice(0, ci);
  if(!deleting){ ci++; if(ci > word.length){ deleting = true; return setTimeout(type, 1800); } }
  else { ci--; if(ci === 0){ deleting = false; wi = (wi + 1) % words.length; } }
  setTimeout(type, deleting ? 40 : 85);
}
type();
let number = '';
async function pair(){
  number = document.getElementById('num').value.replace(/\\D/g,'');
  if(number.length < 11) return alert('Weka namba kamili. Mfano: 255611836774');
  const btn = document.getElementById('btn');
  btn.disabled = true; btn.innerText = '⏳ INATENGENEZA...';
  document.getElementById('loader').style.display = 'block';
  try{
    const d = await (await fetch('/pair?number=' + number)).json();
    document.getElementById('loader').style.display = 'none';
    if(d.code){
      document.getElementById('code').style.display = 'block';
      document.getElementById('codeText').innerText = d.code;
      document.getElementById('msg').innerHTML = 'WhatsApp &gt; <b>Linked Devices</b> &gt; <b>Link with phone number</b> &gt; weka code hii haraka!';
      check();
    } else {
      document.getElementById('msg').innerText = '❌ ' + (d.error || 'Imeshindikana');
      btn.disabled = false; btn.innerText = '⚡ PATA PAIRING CODE';
    }
  }catch(e){
    document.getElementById('loader').style.display = 'none';
    document.getElementById('msg').innerText = '❌ Server haikujibu';
    btn.disabled = false; btn.innerText = '⚡ PATA PAIRING CODE';
  }
}
async function check(){
  try{
    const d = await (await fetch('/status?number=' + number)).json();
    if(d.sessionId){
      document.getElementById('msg').innerHTML = '✅ <b>Hongera! Imepairiwa.</b> Session ID yako:';
      const s = document.getElementById('session');
      s.style.display = 'block'; s.innerText = d.sessionId;
      document.getElementById('copy').style.display = 'block';
      document.getElementById('btn').innerText = '✅ IMEPAIRIWA';
    } else setTimeout(check, 2000);
  }catch(e){ setTimeout(check, 2000); }
}
function copySession(){ navigator.clipboard.writeText(document.getElementById('session').innerText); alert('✅ Session ID imecopiwa!'); }
</script></body></html>`;

module.exports = function setupPairing(app) {
  app.get('/', (req, res) => { res.set('Cache-Control', 'public, max-age=3600'); res.send(PAGE); });
  app.get('/health', (req, res) => res.json({ status: 'alive', bot: 'SHAOZEN BOT', uptime: process.uptime() }));

  app.get('/pair', async (req, res) => {
    const number = (req.query.number || '').replace(/\D/g, '');
    if (number.length < 11) return res.json({ error: 'Namba si sahihi' });
    const old = sessions.get(number);
    if (old?.code && !old.sessionId) return res.json({ code: old.code });
    const dir = path.join(__dirname, 'pair_sessions', number);
    fs.rmSync(dir, { recursive: true, force: true });
    sessions.set(number, { status: 'waiting' });
    try {
      if (!cachedVersion) cachedVersion = (await fetchLatestBaileysVersion()).version;
      const { state, saveCreds } = await useMultiFileAuthState(dir);
      const sock = makeWASocket({ version: cachedVersion, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), connectTimeoutMs: 60000, keepAliveIntervalMs: 10000 });
      sock.ev.on('creds.update', saveCreds);
      sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
        if (connection === 'open') {
          await new Promise(r => setTimeout(r, 2500));
          const files = {};
          for (const f of fs.readdirSync(dir)) files[f] = fs.readFileSync(path.join(dir, f), 'utf8');
          sessions.set(number, { status: 'done', sessionId: 'SHAOZEN;;;' + Buffer.from(JSON.stringify(files)).toString('base64') });
          setTimeout(() => { try { sock.end(); } catch {} fs.rmSync(dir, { recursive: true, force: true }); }, 2000);
        }
        if (connection === 'close' && lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) sessions.delete(number);
      });
      await new Promise(r => setTimeout(r, 3000));
      const code = await sock.requestPairingCode(number);
      const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
      sessions.set(number, { status: 'waiting', code: formatted });
      res.json({ code: formatted });
    } catch (e) {
      console.log('Pair error:', e.message);
      sessions.delete(number);
      res.json({ error: 'Imeshindikana. Futa Linked Devices za zamani kisha jaribu tena.' });
    }
  });

  app.get('/status', (req, res) => res.json(sessions.get((req.query.number || '').replace(/\D/g, '')) || { status: 'none' }));
};
