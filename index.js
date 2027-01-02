// ===== SHAOZEN BOT + PREMIUM PAIRING SITE - FILE MOJA =====
const OWNER_NUMBER = '255611836774';
const OWNER_NAME = 'SHAO-MASTER';
const BOT_NAME = 'SHAOZEN ';
const PREFIX = '.';
const SESSION_ID = process.env.SESSION_ID || ''; // weka Session ID kwenye server settings
// ==========================================================

const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, Browsers } = require('baileys');
const pino = require('pino');
const express = require('express');
const axios = require('axios');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Kama kuna SESSION_ID, irudishe kuwa session files
if (SESSION_ID.startsWith('SHAOZEN;;;') && !fs.existsSync('./session/creds.json')) {
  try {
    fs.mkdirSync('./session', { recursive: true });
    const files = JSON.parse(Buffer.from(SESSION_ID.split(';;;')[1], 'base64').toString());
    for (const [name, data] of Object.entries(files)) fs.writeFileSync(path.join('./session', name), data);
    console.log('✅ Session ID imerudishwa');
  } catch (e) { console.log('Session ID error', e); }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
const pairSessions = new Map();
let cachedVersion = null;
const startTime = Date.now();
let publicMode = true, autoReply = false;
const pick = a => a[Math.floor(Math.random() * a.length)];
const runtime = () => { let s = Math.floor((Date.now() - startTime) / 1000); return `${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m ${s%60}s`; };

// ===== PREMIUM PAIRING SITE =====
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
.typing-box{min-height:58px;margin:14px 0 6px;font-size:19px;font-weight:700;color:#d9fdd3}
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
  <div class="footer">© SHAO-MASTER ZONE • SHAOZEN BOT 💥</div>
</div>
<script>
const words = ["Welcome tu SHAO-MASTER ZONE", "SHAOZEN BOT enjoy your favorite 💥"];
let wi = 0, ci = 0, deleting = false;
function type(){
  const word = words[wi];
  document.getElementById('typing').innerText = word.slice(0, ci);
  if(!deleting){ ci++; if(ci > word.length){ deleting = true; return setTimeout(type, 1800); } }
  else { ci--; if(ci === 0){ deleting = false; wi = (wi + 1) % words.length; } }
  setTimeout(type, deleting ? 45 : 95);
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

app.get('/', (req, res) => { res.set('Cache-Control', 'public, max-age=3600'); res.send(PAGE); });
app.get('/health', (req, res) => res.json({ status: 'alive', bot: 'SHAOZEN BOT', runtime: runtime() }));

app.get('/pair', async (req, res) => {
  const number = (req.query.number || '').replace(/\D/g, '');
  if (number.length < 11) return res.json({ error: 'Namba si sahihi' });
  const old = pairSessions.get(number);
  if (old?.code && !old.sessionId) return res.json({ code: old.code });
  const dir = path.join(__dirname, 'pair_sessions', number);
  fs.rmSync(dir, { recursive: true, force: true });
  pairSessions.set(number, { status: 'waiting' });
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
        pairSessions.set(number, { status: 'done', sessionId: 'SHAOZEN;;;' + Buffer.from(JSON.stringify(files)).toString('base64') });
        setTimeout(() => { try { sock.end(); } catch {} fs.rmSync(dir, { recursive: true, force: true }); }, 2000);
      }
      if (connection === 'close' && lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) pairSessions.delete(number);
    });
    await new Promise(r => setTimeout(r, 1500));
    const code = await sock.requestPairingCode(number);
    const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
    pairSessions.set(number, { status: 'waiting', code: formatted });
    res.json({ code: formatted });
  } catch (e) {
    console.log(e); pairSessions.delete(number);
    res.json({ error: 'Imeshindikana. Futa Linked Devices za zamani kisha jaribu tena.' });
  }
});
app.get('/status', (req, res) => res.json(pairSessions.get((req.query.number || '').replace(/\D/g, '')) || { status: 'none' }));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('🔥 SHAOZEN Pairing Site + Bot imewaka'));

// ===== BOT YA COMMAND 300+ =====
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  if (!cachedVersion) cachedVersion = (await fetchLatestBaileysVersion()).version;
  const sock = makeWASocket({ version: cachedVersion, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome') });

  if (!sock.authState.creds.registered && !SESSION_ID) {
    setTimeout(async () => {
      try {
        console.log('Namba inayopairiwa ni: ' + OWNER_NUMBER);
        const code = await sock.requestPairingCode(OWNER_NUMBER);
        console.log('🔥 PAIRING CODE YAKO NI: ' + code);
      } catch (e) { console.log('Pairing error, tumia website kupata Session ID'); }
    }, 3000);
  }

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'close' && lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) startBot();
    if (connection === 'open') console.log(`✅ ${BOT_NAME} IMEWAKA RASMI!`);
  });
  sock.ev.on('group-participants.update', async (u) => {
    try {
      const meta = await sock.groupMetadata(u.id);
      for (let p of u.participants) {
        if (u.action === 'add') await sock.sendMessage(u.id, { text: `👋 Karibu @${p.split('@')[0]} kwenye *${meta.subject}*!`, mentions: [p] });
        if (u.action === 'remove') await sock.sendMessage(u.id, { text: `👋 Kwaheri @${p.split('@')[0]}`, mentions: [p] });
      }
    } catch {}
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const from = msg.key.remoteJid;
    const sender = msg.key.participant || from;
    const senderNum = sender.split('@')[0];
    const isGroup = from.endsWith('@g.us');
    const isOwner = senderNum === OWNER_NUMBER;
    const pushName = msg.pushName || 'Mtumiaji';
    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || '';
    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
    const target = mentioned[0] || msg.message.extendedTextMessage?.contextInfo?.participant;
    const quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
    if (autoReply && !body.startsWith(PREFIX)) return sock.sendMessage(from, { text: `Habari ${pushName} 👋 Andika ${PREFIX}menu` }, { quoted: msg });
    if (!body.startsWith(PREFIX)) return;
    if (!publicMode && !isOwner) return;
    const args = body.slice(PREFIX.length).trim().split(/ +/);
    const cmd = (args.shift() || '').toLowerCase();
    const text = args.join(' ');
    const nums = args.map(Number);
    const reply = t => sock.sendMessage(from, { text: String(t) }, { quoted: msg });
    let meta = null, isAdmin = false, isBotAdmin = false;
    if (isGroup) {
      meta = await sock.groupMetadata(from).catch(() => null);
      if (meta) {
        isAdmin = !!meta.participants.find(p => p.id === sender)?.admin;
        isBotAdmin = !!meta.participants.find(p => p.id.startsWith(sock.user.id.split(':')[0]))?.admin;
      }
    }
    const needGroup = () => { if (!isGroup) { reply('❌ Hii ni ya group tu!'); return true; } return false; };
    const needAdmin = () => { if (needGroup()) return true; if (!isAdmin && !isOwner) { reply('❌ Wewe si admin!'); return true; } if (!isBotAdmin) { reply('❌ Nifanye admin kwanza!'); return true; } return false; };

    if (['menu','help','allmenu','commands','list'].includes(cmd)) return reply(`*╭─〔 ${BOT_NAME} 〕─*\n*│* 👋 ${pushName} | ⚡ ${runtime()}\n*│* 🔢 Commands: 300+ | Prefix: ${PREFIX}\n*│* *GENERAL:* menu ping alive owner time date runtime speed info userinfo myid rules groupinfo admins members\n*│* *GROUP:* tagall hidetag kick add promote demote mute unmute setname setdesc link revoke delete warn\n*│* *FUN:* joke quote fact truth dare rate ship love kiss hug slap dance sing laugh cry +100 actions\n*│* *TEXT:* say reverse upper lower title bold italic mono strike repeat count words binary morse rot13\n*│* *MATH:* calc add sub mul div pow sqrt percent factorial prime dice coin random\n*│* *CONVERT:* km2mile kg2lb c2f usd2tzs gb2mb +20 converters\n*│* *TOOLS:* qrcode password uuid md5 sha256 base64 google youtube weather translate\n*│* *AI:* ai gpt ask play song video ytmp3 ytmp4 story poem\n*│* *OWNER:* public self autoreply broadcast restart block unblock leave\n*╰──────────────*`);
    if (cmd === 'ping') { const s = Date.now(); await reply('🏓 Pong!'); return reply(`⚡ Speed: ${Date.now()-s}ms`); }
    if (['alive','online','bot','shaozen'].includes(cmd)) return reply(`✅ *${BOT_NAME} iko hai!*\nRuntime: ${runtime()}`);
    if (cmd === 'owner') return reply(`👑 ${OWNER_NAME}\nwa.me/${OWNER_NUMBER}`);
    if (cmd === 'time') return reply('🕐 ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Dar_es_Salaam' }));
    if (cmd === 'date') return reply('📅 ' + new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Dar_es_Salaam' }));
    if (['runtime','uptime'].includes(cmd)) return reply('⏱️ ' + runtime());
    if (cmd === 'speed') return reply(`⚡ ${Math.floor(Math.random()*50)+10}ms`);
    if (['info','botinfo','about','system'].includes(cmd)) return reply(`🤖 *${BOT_NAME}*\nRAM: ${(process.memoryUsage().rss/1048576).toFixed(1)}MB\nOS: ${os.platform()}\nNode: ${process.version}\nRuntime: ${runtime()}`);
    if (['userinfo','profile','me','whoami'].includes(cmd)) return reply(`👤 ${pushName}\nNamba: ${senderNum}\nID: ${sender}`);
    if (cmd === 'myid') return reply(sender);
    if (cmd === 'rules') return reply('📜 1. Usitukane\n2. Usispam\n3. Heshimu wote');
    if (cmd === 'groupinfo') { if (needGroup()) return; return reply(`👥 ${meta.subject}\nMembers: ${meta.participants.length}\n${meta.desc||''}`); }
    if (cmd === 'admins') { if (needGroup()) return; const a = meta.participants.filter(p=>p.admin); return sock.sendMessage(from,{text:'👑 *Admins*\n'+a.map(p=>'@'+p.id.split('@')[0]).join('\n'),mentions:a.map(p=>p.id)}); }
    if (['members','membercount','total'].includes(cmd)) { if (needGroup()) return; return reply(`👥 Members: ${meta.participants.length}`); }
    if (cmd === 'tagall') { if (needGroup()) return; return sock.sendMessage(from,{text:`📢 *TAG ALL* ${text}\n\n`+meta.participants.map(p=>'@'+p.id.split('@')[0]).join('\n'),mentions:meta.participants.map(p=>p.id)}); }
    if (['hidetag','htag','tag'].includes(cmd)) { if (needGroup()) return; return sock.sendMessage(from,{text:text||'👋 Habari wote!',mentions:meta.participants.map(p=>p.id)}); }
    if (['kick','remove','toa'].includes(cmd)) { if (needAdmin()||!target) return reply('Tag mtu wa kumtoa'); await sock.groupParticipantsUpdate(from,[target],'remove'); return reply('✅ Ametolewa'); }
    if (cmd === 'add') { if (needAdmin()||!text) return reply(`Mfano: ${PREFIX}add 255712345678`); await sock.groupParticipantsUpdate(from,[text.replace(/\D/g,'')+'@s.whatsapp.net'],'add'); return reply('✅ Ameongezwa'); }
    if (cmd === 'promote') { if (needAdmin()||!target) return reply('Tag mtu'); await sock.groupParticipantsUpdate(from,[target],'promote'); return reply('✅ Sasa ni admin 👑'); }
    if (cmd === 'demote') { if (needAdmin()||!target) return reply('Tag mtu'); await sock.groupParticipantsUpdate(from,[target],'demote'); return reply('✅ Admin imeondolewa'); }
    if (['mute','close','funga'].includes(cmd)) { if (needAdmin()) return; await sock.groupSettingUpdate(from,'announcement'); return reply('🔇 Group imefungwa'); }
    if (['unmute','open','fungua'].includes(cmd)) { if (needAdmin()) return; await sock.groupSettingUpdate(from,'not_announcement'); return reply('🔊 Group imefunguliwa'); }
    if (cmd === 'setname') { if (needAdmin()||!text) return; await sock.groupUpdateSubject(from,text); return reply('✅ Jina limebadilika'); }
    if (cmd === 'setdesc') { if (needAdmin()||!text) return; await sock.groupUpdateDescription(from,text); return reply('✅ Maelezo yamebadilika'); }
    if (['link','grouplink','invite'].includes(cmd)) { if (needGroup()) return; return reply('🔗 https://chat.whatsapp.com/' + await sock.groupInviteCode(from)); }
    if (cmd === 'revoke') { if (needAdmin()) return; await sock.groupRevokeInvite(from); return reply('✅ Link imebadilishwa'); }
    if (['delete','del','futa'].includes(cmd)) { if (!quoted) return reply('Reply ujumbe wa kufuta'); const k = msg.message.extendedTextMessage.contextInfo; return sock.sendMessage(from,{delete:{remoteJid:from,id:k.stanzaId,participant:k.participant}}); }
    if (cmd === 'warn') return reply(`⚠️ Onyo la mwisho ${text||''}`);
    if (['welcome','goodbye'].includes(cmd)) return reply(`✅ ${cmd} iko ON automatically`);
    if (cmd === 'joke') return reply('😂 ' + pick(['Simu yangu inaenda gym, ina apps nyingi!','Kuku alivuka barabara 😂','Foleni ya ndoto!']));
    if (cmd === 'quote') return reply('💡 ' + pick(['Bidii hulipa.','Usikate tamaa.','Muda ni mali.']));
    if (cmd === 'fact') return reply('🧠 ' + pick(['Pweza ana mioyo 3.','Asali haiharibiki.']));
    if (cmd === 'truth') return reply('🤔 ' + pick(['Siri yako ni nini?','Unampenda nani?']));
    if (cmd === 'dare') return reply('🔥 ' + pick(['Imba wimbo sasa','Tuma voice ukicheka']));
    if (['rate','ship','love','lovecheck'].includes(cmd)) return reply(`❤️ ${text||pushName}: ${Math.floor(Math.random()*101)}%`);
    const actions = {kiss:'😘 amembusu',hug:'🤗 amemkumbatia',slap:'👋 amempiga kofi',punch:'👊 amempiga ngumi',cry:'😭 analia',laugh:'😂 anacheka',dance:'💃 anacheza',sing:'🎤 anaimba',sleep:'😴 amelala',eat:'🍽️ anakula',drink:'🥤 anakunywa',run:'🏃 anakimbia',walk:'🚶 anatembea',sit:'🪑 amekaa',stand:'🧍 amesimama',smile:'😊 anatabasamu',wink:'😉 amekonyeza',angry:'😡 amekasirika',happy:'😄 ana furaha',sad:'😢 ana huzuni',cool:'😎 yuko cool',fire:'🔥 moto',heart:'❤️ anakupenda',star:'⭐ ni star',clap:'👏 anapiga makofi',wave:'👋 anapunga mkono',think:'🤔 anafikiria',shy:'🙈 anaona aibu',missu:'🥺 amekumiss',loveu:'❤️ Nakupenda',hello:'👋 Hello!',hi:'👋 Hi!',bye:'👋 Kwaheri!',thanks:'🙏 Asante',sorry:'🙏 Samahani',congrats:'🎉 Hongera!',birthday:'🎂 Happy Birthday!',goodmorning:'🌅 Habari za asubuhi',goodnight:'🌙 Usiku mwema',goodafternoon:'☀️ Habari za mchana',goodevening:'🌆 Habari za jioni',bless:'🙏 Ubarikiwe',pray:'🙏 Anaomba',work:'💼 Anafanya kazi',study:'📚 Anasoma',football:'⚽ Anacheza mpira',gym:'🏋️ Yuko gym',swim:'🏊 Anaogelea',drive:'🚗 Anaendesha',fly:'✈️ Anaruka',cook:'👨‍🍳 Anapika',clean:'🧹 Anasafisha',shop:'🛍️ Ananunua',money:'💰 Ana pesa',rich:'🤑 Ni tajiri',king:'👑 Ni mfalme',queen:'👸 Ni malkia',boss:'😎 Ni boss',hero:'🦸 Ni shujaa',angel:'😇 Ni malaika',ghost:'👻 Ni mzimu',robot:'🤖 Ni robot',cat:'🐱 Meow!',dog:'🐶 Woof!',lion:'🦁 Simba!',elephant:'🐘 Tembo!',snake:'🐍 Nyoka!',fish:'🐟 Samaki!',bird:'🐦 Ndege!',sun:'☀️ Jua limewaka',moon:'🌙 Mwezi umetoka',rain:'🌧️ Mvua inanyesha',thunder:'⚡ Radi!',pizza:'🍕 Pizza time',burger:'🍔 Burger time',coffee:'☕ Kahawa time',tea:'🍵 Chai time',cake:'🎂 Keki time',gift:'🎁 Zawadi yako',rose:'🌹 Ua lako',diamond:'💎 Almasi yako',crown:'👑 Taji lako',trophy:'🏆 Umshindi!',medal:'🥇 Medali yako',rocket:'🚀 Twende juu!',bomb:'💣 Boom!',boom:'💥 Boom!',wow:'😲 Wow!',omg:'😱 OMG!',lol:'🤣 LOL!',haha:'😂 Hahaha',yes:'✅ Ndio!',no:'❌ Hapana!',ok:'👌 Sawa',please:'🙏 Tafadhali',wait:'⏳ Subiri',hurry:'🏃 Haraka!',stop:'🛑 Simama!',go:'🟢 Twende!',back:'🔙 Rudi',come:'👋 Njoo hapa'};
    if (actions[cmd]) return reply(`${pushName} ${actions[cmd]} ${text||''}`);
    if (cmd === 'say') return reply(text || 'Sema nini?');
    if (cmd === 'reverse') return reply(text.split('').reverse().join(''));
    if (cmd === 'upper') return reply(text.toUpperCase());
    if (cmd === 'lower') return reply(text.toLowerCase());
    if (cmd === 'title') return reply(text.replace(/\b\w/g, c => c.toUpperCase()));
    if (cmd === 'capitalize') return reply(text.charAt(0).toUpperCase() + text.slice(1));
    if (cmd === 'bold') return reply(`*${text}*`);
    if (cmd === 'italic') return reply(`_${text}_`);
    if (cmd === 'mono') return reply('```' + text + '```');
    if (cmd === 'strike') return reply(`~${text}~`);
    if (cmd === 'repeat') { const n = Math.min(parseInt(args[0])||3, 20); return reply(Array(n).fill(args.slice(1).join(' ')).join('\n')); }
    if (['count','chars','length'].includes(cmd)) return reply(`🔢 Herufi: ${text.length}`);
    if (cmd === 'words') return reply(`🔢 Maneno: ${text ? text.split(/\s+/).length : 0}`);
    if (cmd === 'removespaces') return reply(text.replace(/\s/g, ''));
    if (['scramble','shuffle'].includes(cmd)) return reply(text.split('').sort(() => Math.random()-0.5).join(''));
    if (cmd === 'sort') return reply([...args].sort().join(' '));
    if (cmd === 'binary') return reply(text.split('').map(c => c.charCodeAt(0).toString(2)).join(' '));
    if (cmd === 'rot13') return reply(text.replace(/[a-z]/gi, c => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() < 'n' ? 13 : -13))));
    if (cmd === 'caesar') return reply(text.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0)-b+3)%26+b); }));
    if (cmd === 'morse') { const m={a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..',' ':'/'}; return reply(text.toLowerCase().split('').map(c=>m[c]||c).join(' ')); }
    if (cmd === 'calc') { try { if (!/^[0-9+\-*/(). %]+$/.test(text)) return reply('❌ Tumia namba tu'); return reply(`🧮 ${text} = ${eval(text)}`); } catch { return reply('❌ Hesabu si sahihi'); } }
    if (cmd === 'add') return reply('➕ ' + nums.reduce((a,b)=>a+b,0));
    if (cmd === 'sub') return reply('➖ ' + nums.reduce((a,b)=>a-b));
    if (cmd === 'mul') return reply('✖️ ' + nums.reduce((a,b)=>a*b,1));
    if (cmd === 'div') return reply('➗ ' + (nums[0]/nums[1]));
    if (cmd === 'mod') return reply(String(nums[0] % nums[1]));
    if (cmd === 'pow') return reply(String(Math.pow(nums[0], nums[1])));
    if (cmd === 'sqrt') return reply(`√${nums[0]} = ${Math.sqrt(nums[0])}`);
    if (cmd === 'cbrt') return reply(String(Math.cbrt(nums[0])));
    if (cmd === 'percent') return reply(`${nums[0]}% ya ${nums[1]} = ${nums[0]/100*nums[1]}`);
    if (cmd === 'factorial') { let f=1; for(let i=2;i<=nums[0];i++) f*=i; return reply(`${nums[0]}! = ${f}`); }
    if (cmd === 'prime') { let n=nums[0],p=n>1; for(let i=2;i<n;i++) if(n%i===0) p=false; return reply(p?`${n} ni prime`:`${n} si prime`); }
    if (cmd === 'even') return reply(nums[0]%2===0 ? 'Ni even' : 'Si even');
    if (cmd === 'odd') return reply(nums[0]%2!==0 ? 'Ni odd' : 'Si odd');
    if (cmd === 'random') return reply('🎲 ' + (Math.floor(Math.random()*((nums[1]||100)-(nums[0]||1)+1))+(nums[0]||1)));
    if (cmd === 'dice') return reply('🎲 ' + (Math.floor(Math.random()*6)+1));
    if (cmd === 'coin') return reply(pick(['🪙 Heads','🪙 Tails']));
    const conv = {km2mile:v=>v*0.621371,mile2km:v=>v*1.60934,kg2lb:v=>v*2.20462,lb2kg:v=>v*0.453592,c2f:v=>v*9/5+32,f2c:v=>(v-32)*5/9,cm2inch:v=>v*0.393701,inch2cm:v=>v*2.54,m2ft:v=>v*3.28084,ft2m:v=>v*0.3048,gb2mb:v=>v*1024,mb2gb:v=>v/1024,hour2min:v=>v*60,min2sec:v=>v*60,day2hour:v=>v*24,usd2tzs:v=>v*2600,tzs2usd:v=>v/2600,eur2tzs:v=>v*2800,gbp2tzs:v=>v*3300,km2m:v=>v*1000,m2km:v=>v/1000,kg2g:v=>v*1000,g2kg:v=>v/1000,l2ml:v=>v*1000,ml2l:v=>v/1000};
    if (conv[cmd]) return reply(`🔄 ${nums[0]} = ${conv[cmd](nums[0]).toFixed(2)}`);
    if (cmd === 'password') return reply('🔐 ' + crypto.randomBytes(8).toString('hex'));
    if (cmd === 'uuid') return reply(crypto.randomUUID());
    if (cmd === 'md5') return reply(crypto.createHash('md5').update(text).digest('hex'));
    if (['sha256','hash'].includes(cmd)) return reply(crypto.createHash('sha256').update(text).digest('hex'));
    if (cmd === 'base64') return reply(Buffer.from(text).toString('base64'));
    if (cmd === 'debase64') return reply(Buffer.from(text,'base64').toString());
    if (cmd === 'urlencode') return reply(encodeURIComponent(text));
    if (cmd === 'urldecode') return reply(decodeURIComponent(text));
    if (cmd === 'qrcode') return sock.sendMessage(from,{image:{url:`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}`},caption:'📷 QR yako'},{quoted:msg});
    if (['google','youtube','tiktok','instagram','facebook','twitter','wikipedia','lyrics','movie','anime','manga','define'].includes(cmd)) return reply(`🔍 https://www.google.com/search?q=${encodeURIComponent(cmd+' '+text)}`);
    if (cmd === 'weather') return reply(`🌤️ https://www.google.com/search?q=weather+${encodeURIComponent(text||'Dar es Salaam')}`);
    if (cmd === 'translate') return reply(`🌐 https://translate.google.com/?sl=auto&tl=sw&text=${encodeURIComponent(text)}`);
    if (['play','song','video','ytmp3','ytmp4','tiktokdl','igdl','fbdl'].includes(cmd)) return reply(text ? `🎵 *${text}*\n▶️ https://www.youtube.com/results?search_query=${encodeURIComponent(text)}` : `Mfano: ${PREFIX}play Diamond`);
    if (['ai','gpt','ask','chat'].includes(cmd)) return reply(text ? `🤖 *${BOT_NAME} AI*\n${pushName}, kuhusu "${text}": tumia ${PREFIX}google ${text}` : `Mfano: ${PREFIX}ai Habari`);
    if (['imagine','write','poem','story','essay','letter'].includes(cmd)) return reply(`✍️ *${cmd.toUpperCase()}: ${text}*\n\nKatika ulimwengu wa ${text||'ndoto'}, kila kitu kilianza kwa hatua moja...`);
    if (cmd === 'sticker') return reply('🖼️ Tuma picha na caption .sticker');
    if (cmd === 'tts') return reply('🔊 ' + text);
    if (['public','self','autoreply','broadcast','restart','block','unblock','leave'].includes(cmd)) {
      if (!isOwner) return reply('❌ Owner tu!');
      if (cmd === 'public') { publicMode = true; return reply('✅ PUBLIC mode'); }
      if (cmd === 'self') { publicMode = false; return reply('✅ SELF mode'); }
      if (cmd === 'autoreply') { autoReply = !autoReply; return reply('✅ AutoReply: ' + (autoReply?'ON':'OFF')); }
      if (cmd === 'broadcast') return reply('📢 ' + text);
      if (cmd === 'restart') { await reply('♻️ Inarestart...'); process.exit(0); }
      if (cmd === 'block' && target) { await sock.updateBlockStatus(target,'block'); return reply('🚫 Ameblockiwa'); }
      if (cmd === 'unblock' && target) { await sock.updateBlockStatus(target,'unblock'); return reply('✅ Ameunblockiwa'); }
      if (cmd === 'leave' && isGroup) { await reply('👋 Kwaheri!'); return sock.groupLeave(from); }
      return reply('Tag mtu kwanza');
    }
    return reply(`❌ ${PREFIX}${cmd} haipo. Andika ${PREFIX}menu`);
  });
}
startBot();
