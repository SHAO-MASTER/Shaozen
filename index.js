require('dotenv').config();
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, Browsers, downloadMediaMessage } = require('baileys');
const pino = require('pino');
const express = require('express');
const axios = require('axios');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const setupPairing = require('./pair');

const OWNER_NUMBER = process.env.OWNER_NUMBER || '255611836774';
const OWNER_NAME = process.env.OWNER_NAME || 'SHAO-MASTER';
const BOT_NAME = process.env.BOT_NAME || 'SHAOZEN';
const PREFIX = process.env.PREFIX || '.';
const SESSION_ID = process.env.SESSION_ID || '';
const AUDD_TOKEN = process.env.AUDD_TOKEN || '';

if (SESSION_ID.startsWith('SHAOZEN;;;') && !fs.existsSync('./session/creds.json')) {
  try {
    fs.mkdirSync('./session', { recursive: true });
    const files = JSON.parse(Buffer.from(SESSION_ID.split(';;;')[1], 'base64').toString());
    for (const [n, d] of Object.entries(files)) fs.writeFileSync(path.join('./session', n), d);
  } catch {}
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
setupPairing(app);
const PORT = process.env.SERVER_PORT || process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log('🔥 SHAOZEN Pairing Site imewaka port', PORT));

const startTime = Date.now();
let publicMode = true, autoReplyAI = true; // AI auto reply iko ON kuanzia mwanzo
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = n => Math.floor(Math.random() * n);
const runtime = () => { let s = Math.floor((Date.now() - startTime) / 1000); return `${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m ${s%60}s`; };

// ===== GROUP PROTECTION SETTINGS =====
const groupSettings = new Map(); // groupId -> {antilink, antispam, antibadword, antitag, antiviewonce, welcome}
const mutedUsers = new Map();    // groupId -> Set(userId)
const spamTrack = new Map();     // sender -> [timestamps]
const warnCount = new Map();     // groupId+sender -> count
const BADWORDS = ['tusi1','tusi2','fuck','shit','bitch']; // ongeza maneno yako hapa
const getSettings = id => {
  if (!groupSettings.has(id)) groupSettings.set(id, { antilink:false, antispam:false, antibadword:false, antitag:false, antiviewonce:false, welcome:true });
  return groupSettings.get(id);
};

// ===== AI (bila key) =====
async function askAI(question, name) {
  const prompt = `Wewe ni SHAOZEN BOT, msaidizi wa SHAO-MASTER. Jibu kwa Kiswahili kifupi na chenye msaada. Mtu anaitwa ${name}. Swali: ${question}`;
  const { data } = await axios.get('https://text.pollinations.ai/' + encodeURIComponent(prompt), { timeout: 30000 });
  return String(data).slice(0, 3500);
}

// ===== MUSIC: tafuta + download audio =====
async function findSong(query) {
  const { data } = await axios.get('https://pipedapi.kavin.rocks/search', { params: { q: query, filter: 'music_songs' }, timeout: 20000 });
  const item = (data.items || []).find(i => i.url && i.url.includes('watch'));
  if (!item) return null;
  const id = item.url.split('v=')[1];
  const { data: streams } = await axios.get('https://pipedapi.kavin.rocks/streams/' + id, { timeout: 20000 });
  const audio = (streams.audioStreams || []).sort((a,b) => b.bitrate - a.bitrate)[0];
  return { title: streams.title || item.title, author: streams.uploader || '', thumb: streams.thumbnailUrl || item.thumbnail, audioUrl: audio?.url, videoUrl: 'https://youtube.com/watch?v=' + id };
}

// ===== COMMANDS 500+ (Map = speed kubwa) =====
const C = new Map();
const reg = (names, fn) => (Array.isArray(names) ? names : [names]).forEach(n => C.set(n, fn));

reg(['menu','help','allmenu','commands','list','cmd'], x => x.reply(`*╭─〔 ${BOT_NAME} BOT 〕─*\n*│* 👋 ${x.pushName} | ⚡ ${runtime()}\n*│* 🔢 Commands: ${C.size}+ | Prefix: ${PREFIX}\n*│* 👑 Owner: ${OWNER_NAME}\n*│*\n*│* *🛡️ ULINZI:* antilink antispam antibadword antitag antiviewonce lock unlock muteuser unmuteuser settings\n*│* *🎵 MUZIKI:* play song video download shazam lyrics\n*│* *🤖 AI:* ai gpt ask autoreply\n*│* *GENERAL:* ping alive owner time date runtime speed info userinfo\n*│* *GROUP:* tagall hidetag kick add promote demote mute unmute link delete admins\n*│* *FUN:* joke quote fact truth dare rate ship love +150 actions\n*│* *GAME:* dice coin rps guess slot\n*│* *TEXT/MATH:* say reverse upper calc add sub mul div sqrt\n*│* *CONVERT/SEARCH:* km2mile usd2tzs google youtube tiktok +90\n*│* *TOOLS:* qrcode password uuid md5 base64 weather translate\n*│* *OWNER:* public self restart block leave\n*╰─ POWERED BY KINGSHAO 👑*`));
reg('ping', async x => { const s = Date.now(); await x.reply('🏓 Pong!'); return x.reply(`⚡ Speed: ${Date.now()-s}ms`); });
reg(['alive','online','bot','shaozen','status'], x => x.reply(`✅ *${BOT_NAME} iko hai!*\nRuntime: ${runtime()}\nCommands: ${C.size}`));
reg('owner', x => x.reply(`👑 ${OWNER_NAME}\nwa.me/${OWNER_NUMBER}`));
reg('time', x => x.reply('🕐 ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Dar_es_Salaam' })));
reg('date', x => x.reply('📅 ' + new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Dar_es_Salaam' })));
reg(['runtime','uptime'], x => x.reply('⏱️ ' + runtime()));
reg('speed', x => x.reply(`⚡ ${rand(50)+10}ms`));
reg(['info','botinfo','about','system','specs'], x => x.reply(`🤖 *${BOT_NAME}*\nRAM: ${(process.memoryUsage().rss/1048576).toFixed(1)}MB\nOS: ${os.platform()}\nNode: ${process.version}\nCommands: ${C.size}\nRuntime: ${runtime()}`));
reg(['userinfo','profile','me','whoami'], x => x.reply(`👤 ${x.pushName}\nNamba: ${x.senderNum}\nID: ${x.sender}`));
reg('myid', x => x.reply(x.sender));
reg('rules', x => x.reply('📜 1. Usitukane\n2. Usispam\n3. Usitume link bila ruhusa\n4. Heshimu wote'));
reg('groupinfo', x => x.needGroup() || x.reply(`👥 ${x.meta.subject}\nMembers: ${x.meta.participants.length}\n${x.meta.desc||''}`));
reg('admins', x => x.needGroup() || (() => { const a = x.meta.participants.filter(p=>p.admin); return x.sock.sendMessage(x.from,{text:'👑 *Admins*\n'+a.map(p=>'@'+p.id.split('@')[0]).join('\n'),mentions:a.map(p=>p.id)}); })());
reg(['members','membercount','total'], x => x.needGroup() || x.reply(`👥 Members: ${x.meta.participants.length}`));

// ===== 🛡️ ULINZI WA GROUP =====
const toggleCmd = key => async x => {
  if (x.needAdmin()) return;
  const s = getSettings(x.from);
  const val = (x.args[0] || '').toLowerCase();
  if (val === 'on') s[key] = true;
  else if (val === 'off') s[key] = false;
  else return x.reply(`Mfano: ${PREFIX}${x.cmd} on  au  ${PREFIX}${x.cmd} off\nSasa hivi: ${s[key] ? 'ON ✅' : 'OFF ❌'}`);
  return x.reply(`🛡️ ${x.cmd.toUpperCase()} sasa ni ${s[key] ? 'ON ✅' : 'OFF ❌'}`);
};
reg('antilink', toggleCmd('antilink'));
reg('antispam', toggleCmd('antispam'));
reg('antibadword', toggleCmd('antibadword'));
reg('antitag', toggleCmd('antitag'));
reg(['antiviewonce','antivo','viewonce'], toggleCmd('antiviewonce'));
reg('welcome', toggleCmd('welcome'));
reg(['settings','protection','ulinzi'], x => { if (x.needGroup()) return; const s = getSettings(x.from); return x.reply(`🛡️ *ULINZI WA GROUP*\nAntilink: ${s.antilink?'ON ✅':'OFF ❌'}\nAntispam: ${s.antispam?'ON ✅':'OFF ❌'}\nAntibadword: ${s.antibadword?'ON ✅':'OFF ❌'}\nAntitag: ${s.antitag?'ON ✅':'OFF ❌'}\nAntiViewOnce: ${s.antiviewonce?'ON ✅':'OFF ❌'}\nWelcome: ${s.welcome?'ON ✅':'OFF ❌'}`); });
reg(['lock','fungagroup'], async x => { if (x.needAdmin()) return; await x.sock.groupSettingUpdate(x.from,'announcement'); return x.reply('🔒 Group imefungwa, admin tu ndio wanaweza kutuma'); });
reg(['unlock','funguagroup'], async x => { if (x.needAdmin()) return; await x.sock.groupSettingUpdate(x.from,'not_announcement'); return x.reply('🔓 Group imefunguliwa, wote wanaweza kutuma'); });
reg('muteuser', x => { if (x.needAdmin()||!x.target) return x.reply('Tag mtu wa kumnyamazisha'); if (!mutedUsers.has(x.from)) mutedUsers.set(x.from, new Set()); mutedUsers.get(x.from).add(x.target); return x.reply('🔇 Amenyamazishwa, ujumbe wake utafutwa automatically'); });
reg('unmuteuser', x => { if (x.needAdmin()||!x.target) return x.reply('Tag mtu'); mutedUsers.get(x.from)?.delete(x.target); return x.reply('🔊 Ameruhusiwa tena'); });

// GROUP
reg('tagall', x => x.needGroup() || x.sock.sendMessage(x.from,{text:`📢 *TAG ALL* ${x.text}\n\n`+x.meta.participants.map(p=>'@'+p.id.split('@')[0]).join('\n'),mentions:x.meta.participants.map(p=>p.id)}));
reg(['hidetag','htag','tag'], x => x.needGroup() || x.sock.sendMessage(x.from,{text:x.text||'👋 Habari wote!',mentions:x.meta.participants.map(p=>p.id)}));
reg(['kick','remove','toa'], async x => { if (x.needAdmin()||!x.target) return x.reply('Tag mtu wa kumtoa'); await x.sock.groupParticipantsUpdate(x.from,[x.target],'remove'); return x.reply('✅ Ametolewa'); });
reg('add', async x => { if (x.needAdmin()||!x.text) return x.reply(`Mfano: ${PREFIX}add 255712345678`); await x.sock.groupParticipantsUpdate(x.from,[x.text.replace(/\D/g,'')+'@s.whatsapp.net'],'add'); return x.reply('✅ Ameongezwa'); });
reg('promote', async x => { if (x.needAdmin()||!x.target) return x.reply('Tag mtu'); await x.sock.groupParticipantsUpdate(x.from,[x.target],'promote'); return x.reply('✅ Sasa ni admin 👑'); });
reg('demote', async x => { if (x.needAdmin()||!x.target) return x.reply('Tag mtu'); await x.sock.groupParticipantsUpdate(x.from,[x.target],'demote'); return x.reply('✅ Admin imeondolewa'); });
reg(['mute','close','funga'], async x => { if (x.needAdmin()) return; await x.sock.groupSettingUpdate(x.from,'announcement'); return x.reply('🔇 Group imefungwa'); });
reg(['unmute','open','fungua'], async x => { if (x.needAdmin()) return; await x.sock.groupSettingUpdate(x.from,'not_announcement'); return x.reply('🔊 Group imefunguliwa'); });
reg('setname', async x => { if (x.needAdmin()||!x.text) return; await x.sock.groupUpdateSubject(x.from,x.text); return x.reply('✅ Jina limebadilika'); });
reg('setdesc', async x => { if (x.needAdmin()||!x.text) return; await x.sock.groupUpdateDescription(x.from,x.text); return x.reply('✅ Maelezo yamebadilika'); });
reg(['link','grouplink','invite'], async x => x.needGroup() || x.reply('🔗 https://chat.whatsapp.com/' + await x.sock.groupInviteCode(x.from)));
reg('revoke', async x => { if (x.needAdmin()) return; await x.sock.groupRevokeInvite(x.from); return x.reply('✅ Link imebadilishwa'); });
reg(['delete','del','futa'], x => { if (!x.quoted) return x.reply('Reply ujumbe wa kufuta'); const k = x.msg.message.extendedTextMessage.contextInfo; return x.sock.sendMessage(x.from,{delete:{remoteJid:x.from,id:k.stanzaId,participant:k.participant}}); });
reg('warn', x => x.reply(`⚠️ Onyo la mwisho ${x.text||''}`));

// ===== 🎵 MUZIKI =====
reg(['play','song','music','download','mp3'], async x => {
  if (!x.text) return x.reply(`Mfano: ${PREFIX}play Diamond Platnumz Komasava`);
  await x.reply(`🔍 Natafuta: *${x.text}*...`);
  try {
    const s = await findSong(x.text);
    if (!s || !s.audioUrl) return x.reply(`❌ Sijapata audio, jaribu jina lingine\n▶️ https://www.youtube.com/results?search_query=${encodeURIComponent(x.text)}`);
    await x.sock.sendMessage(x.from, { image: { url: s.thumb }, caption: `🎵 *${s.title}*\n👤 ${s.author}\n▶️ ${s.videoUrl}\n\n⏳ Audio inakuja...` }, { quoted: x.msg });
    return x.sock.sendMessage(x.from, { audio: { url: s.audioUrl }, mimetype: 'audio/mp4', fileName: s.title + '.mp3' }, { quoted: x.msg });
  } catch (e) { return x.reply(`❌ Download imeshindikana sasa hivi\n▶️ https://www.youtube.com/results?search_query=${encodeURIComponent(x.text)}`); }
});
reg(['video','mp4','ytmp4'], async x => {
  if (!x.text) return x.reply(`Mfano: ${PREFIX}video Diamond`);
  try {
    const s = await findSong(x.text);
    return x.reply(s ? `🎬 *${s.title}*\n👤 ${s.author}\n▶️ ${s.videoUrl}` : '❌ Sijapata');
  } catch { return x.reply('❌ Imeshindikana'); }
});
reg('lyrics', x => x.reply(`🎤 https://www.google.com/search?q=${encodeURIComponent('lyrics ' + x.text)}`));

// ===== 🎧 SHAZAM =====
reg(['shazam','recognize','whatsong'], async x => {
  const quoted = x.msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
  const audioMsg = quoted?.audioMessage || x.msg.message.audioMessage;
  if (!audioMsg) return x.reply('🎧 Reply voice note au audio ya wimbo, kisha andika .shazam');
  if (!AUDD_TOKEN) return x.reply('❌ Shazam haijawekwa token. Owner aweke AUDD_TOKEN kwenye .env (token ya bure audd.io)');
  await x.reply('🎧 Nasikiliza wimbo...');
  try {
    const fakeMsg = { key: x.msg.key, message: { audioMessage: audioMsg } };
    const buffer = await downloadMediaMessage(fakeMsg, 'buffer', {});
    const form = new FormData();
    form.append('api_token', AUDD_TOKEN);
    form.append('return', 'apple_music,spotify');
    form.append('file', new Blob([buffer]), 'audio.ogg');
    const { data } = await axios.post('https://api.audd.io/', form, { timeout: 30000 });
    const r = data.result;
    if (!r) return x.reply('❌ Sijaweza kuutambua wimbo huu, jaribu sehemu yenye sauti kubwa zaidi');
    return x.reply(`🎵 *Wimbo umepatikana!*\n\n🎤 Msanii: ${r.artist}\n🎶 Wimbo: ${r.title}\n💿 Album: ${r.album || '-'}\n📅 Mwaka: ${r.release_date || '-'}\n▶️ ${r.song_link || ''}\n\nAndika ${PREFIX}play ${r.artist} ${r.title} kuudownload`);
  } catch (e) { return x.reply('❌ Shazam imeshindikana: ' + e.message); }
});

// ===== 🤖 AI =====
reg(['ai','gpt','ask','chat','botai','uliza'], async x => {
  if (!x.text) return x.reply(`Mfano: ${PREFIX}ai Tanzania ina mikoa mingapi?`);
  try { return x.reply('🤖 ' + await askAI(x.text, x.pushName)); }
  catch { return x.reply('❌ AI haikujibu sasa hivi, jaribu tena'); }
});
reg('autoreply', x => {
  if (!x.isOwner) return x.reply('❌ Owner tu!');
  const v = (x.args[0]||'').toLowerCase();
  if (v === 'on') autoReplyAI = true;
  else if (v === 'off') autoReplyAI = false;
  else return x.reply(`Mfano: ${PREFIX}autoreply on/off\nSasa: ${autoReplyAI?'ON ✅':'OFF ❌'}`);
  return x.reply(`🤖 AutoReply AI sasa ni ${autoReplyAI?'ON ✅':'OFF ❌'}`);
});

// FUN + ACTIONS
reg('joke', x => x.reply('😂 ' + pick(['Simu yangu inaenda gym, ina apps nyingi!','Kuku alivuka barabara 😂','Foleni ya ndoto!'])));
reg('quote', x => x.reply('💡 ' + pick(['Bidii hulipa.','Usikate tamaa.','Muda ni mali.'])));
reg('fact', x => x.reply('🧠 ' + pick(['Pweza ana mioyo 3.','Asali haiharibiki.'])));
reg('truth', x => x.reply('🤔 ' + pick(['Siri yako ni nini?','Unampenda nani?'])));
reg('dare', x => x.reply('🔥 ' + pick(['Imba wimbo sasa','Tuma voice ukicheka'])));
reg(['rate','ship','love','lovecheck','beauty','smart','coolrate','hot','cute','handsome','richrate','luck'], x => x.reply(`📊 ${x.cmd} ya ${x.text||x.pushName}: ${rand(101)}%`));
const actions = {kiss:'😘 amembusu',hug:'🤗 amemkumbatia',slap:'👋 amempiga kofi',punch:'👊 amempiga ngumi',kick2:'🦵 amempiga teke',bite:'😬 amemuuma',pat:'🫳 amempapasa',poke:'👉 amemgusa',cry:'😭 analia',laugh:'😂 anacheka',dance:'💃 anacheza',sing:'🎤 anaimba',sleep:'😴 amelala',eat:'🍽️ anakula',drink:'🥤 anakunywa',run:'🏃 anakimbia',walk:'🚶 anatembea',sit:'🪑 amekaa',stand:'🧍 amesimama',smile:'😊 anatabasamu',wink:'😉 amekonyeza',angry:'😡 amekasirika',happy:'😄 ana furaha',sad:'😢 ana huzuni',cool:'😎 yuko cool',fire:'🔥 moto',heart:'❤️ anakupenda',star:'⭐ ni star',clap:'👏 anapiga makofi',wave:'👋 anapunga mkono',think:'🤔 anafikiria',shy:'🙈 anaona aibu',missu:'🥺 amekumiss',loveu:'❤️ Nakupenda',hello:'👋 Hello!',hi:'👋 Hi!',bye:'👋 Kwaheri!',thanks:'🙏 Asante',sorry:'🙏 Samahani',congrats:'🎉 Hongera!',birthday:'🎂 Happy Birthday!',goodmorning:'🌅 Habari za asubuhi',goodnight:'🌙 Usiku mwema',goodafternoon:'☀️ Habari za mchana',goodevening:'🌆 Habari za jioni',welcome2:'🎉 Karibu sana',bless:'🙏 Ubarikiwe',pray:'🙏 Anaomba',work:'💼 Anafanya kazi',study:'📚 Anasoma',play2:'🎮 Anacheza game',football:'⚽ Anacheza mpira',gym:'🏋️ Yuko gym',swim:'🏊 Anaogelea',drive:'🚗 Anaendesha',fly:'✈️ Anaruka',cook:'👨‍🍳 Anapika',clean:'🧹 Anasafisha',wash:'🧼 Anaosha',shop:'🛍️ Ananunua',money:'💰 Ana pesa',rich:'🤑 Ni tajiri',poor:'😅 Hana pesa',king:'👑 Ni mfalme',queen:'👸 Ni malkia',boss:'😎 Ni boss',hero:'🦸 Ni shujaa',angel:'😇 Ni malaika',devil:'😈 Ni shetani',ghost:'👻 Ni mzimu',robot:'🤖 Ni robot',cat:'🐱 Meow!',dog:'🐶 Woof!',lion:'🦁 Simba!',elephant:'🐘 Tembo!',snake:'🐍 Nyoka!',fish:'🐟 Samaki!',bird:'🐦 Ndege!',horse:'🐴 Farasi!',cow:'🐄 Ng\'ombe!',goat:'🐐 Mbuzi!',chicken:'🐔 Kuku!',sun:'☀️ Jua limewaka',moon:'🌙 Mwezi umetoka',rain:'🌧️ Mvua inanyesha',thunder:'⚡ Radi!',snow:'❄️ Barafu!',pizza:'🍕 Pizza time',burger:'🍔 Burger time',coffee:'☕ Kahawa time',tea:'🍵 Chai time',beer:'🍺 Cheers!',wine:'🍷 Cheers!',cake:'🎂 Keki time',gift:'🎁 Zawadi yako',rose:'🌹 Ua lako',diamond:'💎 Almasi yako',crown:'👑 Taji lako',trophy:'🏆 Umshindi!',medal:'🥇 Medali yako',rocket:'🚀 Twende juu!',bomb:'💣 Boom!',boom:'💥 Boom!',wow:'😲 Wow!',omg:'😱 OMG!',lol:'🤣 LOL!',haha:'😂 Hahaha',yes:'✅ Ndio!',no:'❌ Hapana!',ok:'👌 Sawa',please:'🙏 Tafadhali',wait:'⏳ Subiri',hurry:'🏃 Haraka!',stop:'🛑 Simama!',go:'🟢 Twende!',back:'🔙 Rudi',come:'👋 Njoo hapa',king2:'👑 KINGSHAO!',shao:'😎 SHAO-MASTER!',zone:'✨ SHAO-MASTER ZONE!',power:'💪 Nguvu!',speed2:'⚡ Speed kubwa!',win:'🏆 Ameshinda!',lose:'😢 Ameshindwa',fight:'🥊 Anapigana',jump:'🤾 Anaruka juu',spin:'🌀 Anazunguka',hide:'🙈 Anajificha',seek:'👀 Anatafuta',call:'📞 Anapiga simu',text2:'💬 Anatuma ujumbe',photo:'📸 Anapiga picha',video2:'🎥 Anarekodi',music2:'🎵 Anasikiliza muziki',movie2:'🎬 Anaangalia movie',book:'📖 Anasoma kitabu',write2:'✍️ Anaandika',draw:'🎨 Anachora',build:'🏗️ Anajenga',fix:'🔧 Anatengeneza',break:'💥 Amevunja',open2:'🔓 Amefungua',close2:'🔒 Amefunga',lock2:'🔐 Amefunga kwa ufunguo',key:'🔑 Ufunguo wako',shield:'🛡️ Kinga yako',sword:'⚔️ Upanga wako',magic:'🪄 Uchawi!',wizard:'🧙 Mchawi!',vampire:'🧛 Vampire!',zombie:'🧟 Zombie!',alien:'👽 Alien!',ufo:'🛸 UFO!',planet:'🪐 Sayari!',earth:'🌍 Dunia!',africa:'🌍 Afrika!',tanzania:'🇹🇿 Tanzania!',mbeya:'📍 Mbeya!',dar:'📍 Dar es Salaam!'};
for (const [k, v] of Object.entries(actions)) reg(k, x => x.reply(`${x.pushName} ${v} ${x.text||''}`));

// GAMES
reg('dice', x => x.reply('🎲 ' + (rand(6)+1)));
reg('coin', x => x.reply(pick(['🪙 Heads','🪙 Tails'])));
reg('rps', x => { const b = pick(['rock','paper','scissors']); const u = (x.args[0]||'').toLowerCase(); if (!['rock','paper','scissors'].includes(u)) return x.reply(`Mfano: ${PREFIX}rps rock`); const w = u===b?'🤝 Sare!':({rock:'scissors',paper:'rock',scissors:'paper'}[u]===b?'🎉 Umeshinda!':'😢 Umeshindwa'); return x.reply(`Wewe: ${u}\nBot: ${b}\n${w}`); });
reg('guess', x => { const n = rand(10)+1; return x.reply(parseInt(x.args[0])===n ? `🎉 Sahihi! Namba ilikuwa ${n}` : `❌ Hapana, namba ilikuwa ${n}`); });
reg('slot', x => { const s = ['🍒','🍋','🍇','💎','7️⃣']; const r = [pick(s),pick(s),pick(s)]; return x.reply(`🎰 ${r.join(' | ')}\n${r[0]===r[1]&&r[1]===r[2]?'🎉 JACKPOT!':'Jaribu tena'}`); });
reg(['random','rand'], x => x.reply('🎲 ' + (rand((x.nums[1]||100)-(x.nums[0]||1)+1)+(x.nums[0]||1))));
reg('choose', x => x.reply('🤔 Nachagua: ' + pick(x.text.split(',').map(s=>s.trim()).filter(Boolean).length ? x.text.split(',').map(s=>s.trim()) : ['Ndiyo','Hapana'])));
reg('8ball', x => x.reply('🎱 ' + pick(['Ndiyo kabisa','Hapana','Labda','Uliza tena','Hakika'])));

// TEXT
reg('say', x => x.reply(x.text || 'Sema nini?'));
reg('reverse', x => x.reply(x.text.split('').reverse().join('')));
reg('upper', x => x.reply(x.text.toUpperCase()));
reg('lower', x => x.reply(x.text.toLowerCase()));
reg('title', x => x.reply(x.text.replace(/\b\w/g, c => c.toUpperCase())));
reg('capitalize', x => x.reply(x.text.charAt(0).toUpperCase() + x.text.slice(1)));
reg('bold', x => x.reply(`*${x.text}*`));
reg('italic', x => x.reply(`_${x.text}_`));
reg('mono', x => x.reply('```' + x.text + '```'));
reg('strike', x => x.reply(`~${x.text}~`));
reg('repeat', x => x.reply(Array(Math.min(parseInt(x.args[0])||3,20)).fill(x.args.slice(1).join(' ')).join('\n')));
reg(['count','chars','length'], x => x.reply(`🔢 Herufi: ${x.text.length}`));
reg('words', x => x.reply(`🔢 Maneno: ${x.text ? x.text.split(/\s+/).length : 0}`));
reg('removespaces', x => x.reply(x.text.replace(/\s/g, '')));
reg(['scramble','shuffle'], x => x.reply(x.text.split('').sort(() => Math.random()-0.5).join('')));
reg('sort', x => x.reply([...x.args].sort().join(' ')));
reg('binary', x => x.reply(x.text.split('').map(c => c.charCodeAt(0).toString(2)).join(' ')));
reg('rot13', x => x.reply(x.text.replace(/[a-z]/gi, c => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() < 'n' ? 13 : -13)))));
reg('caesar', x => x.reply(x.text.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0)-b+3)%26+b); })));
reg('morse', x => { const m={a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..',' ':'/'}; return x.reply(x.text.toLowerCase().split('').map(c=>m[c]||c).join(' ')); });
reg('mock', x => x.reply(x.text.split('').map((c,i)=>i%2?c.toUpperCase():c.toLowerCase()).join('')));
reg('vapor', x => x.reply(x.text.split('').join(' ')));
reg('claptext', x => x.reply(x.text.split(' ').join(' 👏 ')));

// MATH
reg('calc', x => { try { if (!/^[0-9+\-*/(). %]+$/.test(x.text)) return x.reply('❌ Tumia namba tu'); return x.reply(`🧮 ${x.text} = ${eval(x.text)}`); } catch { return x.reply('❌ Hesabu si sahihi'); } });
reg('add', x => x.reply('➕ ' + x.nums.reduce((a,b)=>a+b,0)));
reg('sub', x => x.reply('➖ ' + x.nums.reduce((a,b)=>a-b)));
reg('mul', x => x.reply('✖️ ' + x.nums.reduce((a,b)=>a*b,1)));
reg('div', x => x.reply('➗ ' + (x.nums[0]/x.nums[1])));
reg('mod', x => x.reply(String(x.nums[0] % x.nums[1])));
reg('pow', x => x.reply(String(Math.pow(x.nums[0], x.nums[1]))));
reg('sqrt', x => x.reply(`√${x.nums[0]} = ${Math.sqrt(x.nums[0])}`));
reg('cbrt', x => x.reply(String(Math.cbrt(x.nums[0]))));
reg('square', x => x.reply(String(x.nums[0]**2)));
reg('cube', x => x.reply(String(x.nums[0]**3)));
reg('percent', x => x.reply(`${x.nums[0]}% ya ${x.nums[1]} = ${x.nums[0]/100*x.nums[1]}`));
reg('factorial', x => { let f=1; for(let i=2;i<=x.nums[0];i++) f*=i; return x.reply(`${x.nums[0]}! = ${f}`); });
reg('prime', x => { let n=x.nums[0],p=n>1; for(let i=2;i<n;i++) if(n%i===0) p=false; return x.reply(p?`${n} ni prime`:`${n} si prime`); });
reg('even', x => x.reply(x.nums[0]%2===0 ? 'Ni even' : 'Si even'));
reg('odd', x => x.reply(x.nums[0]%2!==0 ? 'Ni odd' : 'Si odd'));
reg('abs', x => x.reply(String(Math.abs(x.nums[0]))));
reg('round', x => x.reply(String(Math.round(x.nums[0]))));
reg('floor', x => x.reply(String(Math.floor(x.nums[0]))));
reg('ceil', x => x.reply(String(Math.ceil(x.nums[0]))));
reg('sin', x => x.reply(String(Math.sin(x.nums[0]))));
reg('cos', x => x.reply(String(Math.cos(x.nums[0]))));
reg('tan', x => x.reply(String(Math.tan(x.nums[0]))));
reg('log', x => x.reply(String(Math.log10(x.nums[0]))));
reg('average', x => x.reply('📊 ' + (x.nums.reduce((a,b)=>a+b,0)/x.nums.length)));
reg('max', x => x.reply('📊 Max: ' + Math.max(...x.nums)));
reg('min', x => x.reply('📊 Min: ' + Math.min(...x.nums)));

// CONVERT + SEARCH
const conv = {km2mile:v=>v*0.621371,mile2km:v=>v*1.60934,kg2lb:v=>v*2.20462,lb2kg:v=>v*0.453592,c2f:v=>v*9/5+32,f2c:v=>(v-32)*5/9,c2k:v=>v+273.15,k2c:v=>v-273.15,cm2inch:v=>v*0.393701,inch2cm:v=>v*2.54,m2ft:v=>v*3.28084,ft2m:v=>v*0.3048,gb2mb:v=>v*1024,mb2gb:v=>v/1024,tb2gb:v=>v*1024,mb2kb:v=>v*1024,hour2min:v=>v*60,min2sec:v=>v*60,day2hour:v=>v*24,week2day:v=>v*7,year2day:v=>v*365,usd2tzs:v=>v*2600,tzs2usd:v=>v/2600,eur2tzs:v=>v*2800,tzs2eur:v=>v/2800,gbp2tzs:v=>v*3300,tzs2gbp:v=>v/3300,kes2tzs:v=>v*19,tzs2kes:v=>v/19,km2m:v=>v*1000,m2km:v=>v/1000,m2cm:v=>v*100,cm2m:v=>v/100,kg2g:v=>v*1000,g2kg:v=>v/1000,l2ml:v=>v*1000,ml2l:v=>v/1000,ton2kg:v=>v*1000,kg2ton:v=>v/1000,acre2sqm:v=>v*4046.86,sqm2acre:v=>v/4046.86,kmh2mph:v=>v*0.621371,mph2kmh:v=>v*1.60934,deg2rad:v=>v*Math.PI/180,rad2deg:v=>v*180/Math.PI};
for (const [k, fn] of Object.entries(conv)) reg(k, x => x.reply(`🔄 ${x.nums[0]} = ${fn(x.nums[0]).toFixed(2)}`));
const sites = {google:'https://www.google.com/search?q=',youtube:'https://www.youtube.com/results?search_query=',tiktok:'https://www.tiktok.com/search?q=',instagram:'https://www.instagram.com/explore/tags/',facebook:'https://www.facebook.com/search/top?q=',twitter:'https://twitter.com/search?q=',wikipedia:'https://en.wikipedia.org/wiki/',github:'https://github.com/search?q=',spotify:'https://open.spotify.com/search/',netflix:'https://www.netflix.com/search?q=',amazon:'https://www.amazon.com/s?k=',pinterest:'https://www.pinterest.com/search/pins/?q=',reddit:'https://www.reddit.com/search/?q=',twitch:'https://www.twitch.tv/search?term=',soundcloud:'https://soundcloud.com/search?q=',movie:'https://www.google.com/search?q=movie+',anime:'https://www.google.com/search?q=anime+',manga:'https://www.google.com/search?q=manga+',define:'https://www.google.com/search?q=define+',news:'https://www.google.com/search?q=news+',sports:'https://www.google.com/search?q=sports+',map:'https://www.google.com/maps/search/',image:'https://www.google.com/search?tbm=isch&q=',flight:'https://www.google.com/search?q=flight+',hotel:'https://www.google.com/search?q=hotel+',job:'https://www.google.com/search?q=job+',recipe:'https://www.google.com/search?q=recipe+',bitcoin:'https://www.google.com/search?q=bitcoin+',forex:'https://www.google.com/search?q=forex+',car:'https://www.google.com/search?q=car+',phone:'https://www.google.com/search?q=phone+',laptop:'https://www.google.com/search?q=laptop+',apk:'https://www.google.com/search?q=apk+',wallpaper:'https://www.google.com/search?q=wallpaper+'};
for (const [k, url] of Object.entries(sites)) reg(k, x => x.reply(`🔍 ${url}${encodeURIComponent(x.text)}`));

// TOOLS + OWNER
reg('password', x => x.reply('🔐 ' + crypto.randomBytes(8).toString('hex')));
reg('uuid', x => x.reply(crypto.randomUUID()));
reg('md5', x => x.reply(crypto.createHash('md5').update(x.text).digest('hex')));
reg(['sha256','hash'], x => x.reply(crypto.createHash('sha256').update(x.text).digest('hex')));
reg('sha1', x => x.reply(crypto.createHash('sha1').update(x.text).digest('hex')));
reg('base64', x => x.reply(Buffer.from(x.text).toString('base64')));
reg('debase64', x => x.reply(Buffer.from(x.text,'base64').toString()));
reg('urlencode', x => x.reply(encodeURIComponent(x.text)));
reg('urldecode', x => x.reply(decodeURIComponent(x.text)));
reg('qrcode', x => x.sock.sendMessage(x.from,{image:{url:`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(x.text)}`},caption:'📷 QR yako'},{quoted:x.msg}));
reg('weather', x => x.reply(`🌤️ https://www.google.com/search?q=weather+${encodeURIComponent(x.text||'Dar es Salaam')}`));
reg('translate', x => x.reply(`🌐 https://translate.google.com/?sl=auto&tl=sw&text=${encodeURIComponent(x.text)}`));
reg(['imagine','write','poem','story','essay','letter','rap'], async x => { try { return x.reply('✍️ ' + await askAI(`Andika ${x.cmd} kuhusu: ${x.text}`, x.pushName)); } catch { return x.reply('❌ Imeshindikana'); } });
reg('sticker', x => x.reply('🖼️ Tuma picha na caption .sticker'));
reg('tts', x => x.reply('🔊 ' + x.text));
reg('pair', x => x.reply('🔗 Fungua pairing site ya SHAOZEN BOT upate Session ID'));
reg(['public','self','broadcast','restart','block','unblock','leave'], async x => {
  if (!x.isOwner) return x.reply('❌ Owner tu!');
  if (x.cmd === 'public') { publicMode = true; return x.reply('✅ PUBLIC mode'); }
  if (x.cmd === 'self') { publicMode = false; return x.reply('✅ SELF mode'); }
  if (x.cmd === 'broadcast') return x.reply('📢 ' + x.text);
  if (x.cmd === 'restart') { await x.reply('♻️ Inarestart...'); process.exit(0); }
  if (x.cmd === 'block' && x.target) { await x.sock.updateBlockStatus(x.target,'block'); return x.reply('🚫 Ameblockiwa'); }
  if (x.cmd === 'unblock' && x.target) { await x.sock.updateBlockStatus(x.target,'unblock'); return x.reply('✅ Ameunblockiwa'); }
  if (x.cmd === 'leave' && x.isGroup) { await x.reply('👋 Kwaheri!'); return x.sock.groupLeave(x.from); }
  return x.reply('Tag mtu kwanza');
});
console.log(`🔢 Commands zilizosajiliwa: ${C.size}`);

// ===== BOT =====
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), connectTimeoutMs: 60000, keepAliveIntervalMs: 10000 });

  if (!sock.authState.creds.registered && !SESSION_ID) {
    setTimeout(async () => {
      try {
        console.log('Namba inayopairiwa ni: ' + OWNER_NUMBER);
        const code = await sock.requestPairingCode(OWNER_NUMBER);
        console.log('🔥 PAIRING CODE YAKO NI: ' + code);
      } catch { console.log('⚠️ Pairing imeshindikana, futa session kisha restart.'); }
    }, 4000);
  }
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'close') {
      if (lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) setTimeout(startBot, 3000);
      else console.log('❌ Logged out. Futa session kisha restart.');
    }
    if (connection === 'open') console.log(`✅ ${BOT_NAME} IMEWAKA! Commands: ${C.size}`);
  });
  sock.ev.on('group-participants.update', async (u) => {
    try {
      if (!getSettings(u.id).welcome) return;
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
    const isGroup = from.endsWith('@g.us');
    const isOwner = sender.split('@')[0] === OWNER_NUMBER;
    const pushName = msg.pushName || 'Mtumiaji';
    const raw = msg.message;
    const body = raw.conversation || raw.extendedTextMessage?.text || raw.imageMessage?.caption || raw.videoMessage?.caption || '';

    let meta = null, isAdmin = false, isBotAdmin = false;
    if (isGroup) {
      meta = await sock.groupMetadata(from).catch(() => null);
      if (meta) {
        isAdmin = !!meta.participants.find(p => p.id === sender)?.admin;
        isBotAdmin = !!meta.participants.find(p => p.id.startsWith(sock.user.id.split(':')[0]))?.admin;
      }
    }
    const deleteMsg = () => sock.sendMessage(from, { delete: { remoteJid: from, id: msg.key.id, participant: sender } }).catch(() => {});
    const warnUser = async (reason) => {
      const key = from + sender;
      const n = (warnCount.get(key) || 0) + 1;
      warnCount.set(key, n);
      await deleteMsg();
      if (n >= 3 && isBotAdmin && !isAdmin) {
        warnCount.delete(key);
        await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
        return sock.sendMessage(from, { text: `🚫 @${sender.split('@')[0]} ametolewa kwa ${reason} mara 3`, mentions: [sender] });
      }
      return sock.sendMessage(from, { text: `⚠️ @${sender.split('@')[0]} ${reason}! Onyo ${n}/3`, mentions: [sender] });
    };

    // 👁️ ANTI VIEWONCE
    const viewOnce = raw.viewOnceMessage?.message || raw.viewOnceMessageV2?.message || raw.viewOnceMessageV2Extension?.message;
    if (viewOnce && (!isGroup || getSettings(from).antiviewonce)) {
      try {
        const inner = viewOnce.imageMessage || viewOnce.videoMessage;
        const type = viewOnce.imageMessage ? 'image' : 'video';
        const buffer = await downloadMediaMessage({ key: msg.key, message: viewOnce }, 'buffer', {});
        await sock.sendMessage(from, { [type]: buffer, caption: `👁️ *Anti ViewOnce*\nKutoka: @${sender.split('@')[0]}\n${inner.caption || ''}`, mentions: [sender] });
      } catch {}
      if (!body) return;
    }

    // 🛡️ ULINZI: unafanya kazi kwa wasio admin tu
    if (isGroup && !isAdmin && !isOwner) {
      const s = getSettings(from);
      if (mutedUsers.get(from)?.has(sender)) return deleteMsg();
      if (s.antilink && /(https?:\/\/|www\.|chat\.whatsapp\.com)/i.test(body)) return warnUser('kutuma link');
      if (s.antibadword && BADWORDS.some(w => body.toLowerCase().includes(w))) return warnUser('kutukana');
      if (s.antitag && (raw.extendedTextMessage?.contextInfo?.mentionedJid || []).length >= 5) return warnUser('ku-tag watu wengi');
      if (s.antispam) {
        const now = Date.now();
        const times = (spamTrack.get(sender) || []).filter(t => now - t < 5000);
        times.push(now);
        spamTrack.set(sender, times);
        if (times.length > 5) { spamTrack.set(sender, []); return warnUser('ku-spam'); }
      }
    }

    // 🤖 AUTO REPLY AI: inbox, sio command
    if (!body.startsWith(PREFIX)) {
      if (autoReplyAI && !isGroup && body && !isOwner) {
        try { await sock.sendMessage(from, { text: '🤖 ' + await askAI(body, pushName) }, { quoted: msg }); } catch {}
      }
      return;
    }
    if (!publicMode && !isOwner) return;
    const args = body.slice(PREFIX.length).trim().split(/ +/);
    const cmd = (args.shift() || '').toLowerCase();
    const fn = C.get(cmd);
    if (!fn) return sock.sendMessage(from, { text: `❌ ${PREFIX}${cmd} haipo. Andika ${PREFIX}menu` }, { quoted: msg });

    const x = {
      sock, msg, from, sender, senderNum: sender.split('@')[0], isGroup, isOwner, meta, cmd, args,
      text: args.join(' '), nums: args.map(Number), pushName,
      target: (raw.extendedTextMessage?.contextInfo?.mentionedJid || [])[0] || raw.extendedTextMessage?.contextInfo?.participant,
      quoted: raw.extendedTextMessage?.contextInfo?.quotedMessage,
      reply: t => sock.sendMessage(from, { text: String(t) }, { quoted: msg }),
      needGroup: () => { if (!isGroup) { sock.sendMessage(from, { text: '❌ Hii ni ya group tu!' }, { quoted: msg }); return true; } return false; },
      needAdmin: () => {
        if (!isGroup) { sock.sendMessage(from, { text: '❌ Hii ni ya group tu!' }, { quoted: msg }); return true; }
        if (!isAdmin && !isOwner) { sock.sendMessage(from, { text: '❌ Wewe si admin!' }, { quoted: msg }); return true; }
        if (!isBotAdmin) { sock.sendMessage(from, { text: '❌ Nifanye admin kwanza!' }, { quoted: msg }); return true; }
        return false;
      }
    };
    try { await fn(x); } catch (e) { console.log('Command error:', cmd, e.message); }
  });
}
startBot();
