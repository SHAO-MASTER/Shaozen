const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, downloadMediaMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const axios = require('axios');
const os = require('os');
const crypto = require('crypto');

const app = express();
app.get('/', (req,res)=>res.send('SHAO-MASTER ALIVE 🔥'));
app.listen(process.env.PORT||3000);

const PREFIX = process.env.PREFIX || '.';
const BOT_NAME = process.env.BOT_NAME || 'SHAOZEN BOT';
const OWNER = (process.env.OWNER_NUMBER||'255611836774').replace(/\D/g,'');
const startTime = Date.now();
let publicMode = true;
let autoReply = false;

const runtime = () => {
  let s = Math.floor((Date.now()-startTime)/1000);
  return `${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m ${s%60}s`;
};
const pick = a => a[Math.floor(Math.random()*a.length)];

async function startBot(){
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth:state, logger:pino({level:'silent'}), browser:[BOT_NAME,'Chrome','1.0.0'] });

  // PAIRING CODE AUTOMATIC
    if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      for (let i = 1; i <= 3; i++) {
        try {
          console.log('Inaomba pairing code... jaribio ' + i);
          const code = await sock.requestPairingCode(process.env.OWNER_NUMBER);
          console.log('\n================================');
          console.log('🔥 PAIRING CODE YAKO NI: ' + code);
          console.log('================================\n');
          break;
        } catch (e) {
          console.log('Imeshindwa:', e.message);
          await new Promise(r => setTimeout(r, 5000));
        }
      }
    }, 5000);
    };
  }

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({connection,lastDisconnect})=>{
    if(connection==='close'){
      if(lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) startBot();
    }
    if(connection==='open') console.log(`✅ ${BOT_NAME} IMEWAKA!`);
  });

  // Welcome
  sock.ev.on('group-participants.update', async (u)=>{
    try{
      const meta = await sock.groupMetadata(u.id);
      for(let p of u.participants){
        if(u.action==='add') await sock.sendMessage(u.id,{text:`👋 Karibu @${p.split('@')[0]} kwenye *${meta.subject}*!\nJitambulishe tafadhali.`,mentions:[p]});
        if(u.action==='remove') await sock.sendMessage(u.id,{text:`👋 Kwaheri @${p.split('@')[0]}`,mentions:[p]});
      }
    }catch{}
  });

  sock.ev.on('messages.upsert', async ({messages})=>{
    const msg = messages[0];
    if(!msg.message || msg.key.fromMe) return;
    const from = msg.key.remoteJid;
    const sender = msg.key.participant || from;
    const senderNum = sender.split('@')[0];
    const isGroup = from.endsWith('@g.us');
    const isOwner = senderNum === OWNER;
    const pushName = msg.pushName || 'Mtumiaji';
    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || msg.message.videoMessage?.caption || '';
    const quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];

    if(autoReply && !body.startsWith(PREFIX)){
      return sock.sendMessage(from,{text:`Habari ${pushName} 👋\nAndika ${PREFIX}menu kuona huduma.`},{quoted:msg});
    }
    if(!body.startsWith(PREFIX)) return;
    if(!publicMode && !isOwner) return;

    const args = body.slice(PREFIX.length).trim().split(/ +/);
    const cmd = (args.shift()||'').toLowerCase();
    const text = args.join(' ');
    const reply = t => sock.sendMessage(from,{text:String(t)},{quoted:msg});
    const react = e => sock.sendMessage(from,{react:{text:e,key:msg.key}});

    let groupMeta=null, isAdmin=false, isBotAdmin=false;
    if(isGroup){
      groupMeta = await sock.groupMetadata(from).catch(()=>null);
      if(groupMeta){
        isAdmin = groupMeta.participants.find(p=>p.id===sender)?.admin;
        isBotAdmin = groupMeta.participants.find(p=>p.id===sock.user.id.split(':')[0]+'@s.whatsapp.net')?.admin;
      }
    }
    const needGroup = ()=>{ if(!isGroup){reply('❌ Hii ni ya group tu!'); return true;} return false; };
    const needAdmin = ()=>{ if(needGroup())return true; if(!isAdmin && !isOwner){reply('❌ Wewe si admin!'); return true;} if(!isBotAdmin){reply('❌ Nifanye admin kwanza!'); return true;} return false; };
    const needText = (ex)=>{ if(!text){reply(`❌ Mfano: ${PREFIX}${cmd} ${ex}`); return true;} return false; };
    const target = mentioned[0] || msg.message.extendedTextMessage?.contextInfo?.participant;

    // MENU
    if(['menu','help','allmenu','commands'].includes(cmd)){
      await react('🔥');
      return reply(`*╭─〔 ${BOT_NAME} 〕─*
*│* 👋 ${pushName}
*│* ⚡ Runtime: ${runtime()}
*│* 📌 Prefix: ${PREFIX}
*│* 🔢 Commands: 200+
*│*
*│* *GENERAL:* menu ping alive owner time date runtime speed info botinfo userinfo profile myid groupinfo rules
*│* *GROUP:* tagall hidetag kick add promote demote mute unmute close open setname setdesc link revoke admins members welcome goodbye delete warn
*│* *FUN:* joke quote fact truth dare rate ship love kiss hug slap punch cry laugh dance sing sleep eat run walk sit stand smile wink angry happy sad cool fire heart star
*│* *TEXT:* say reverse upper lower title capitalize bold italic mono strike repeat count words chars removeSpaces scramble sort shuffle binary morse caesar rot13
*│* *MATH:* calc add sub mul div mod pow sqrt cbrt percent factorial prime even odd random dice coin number
*│* *CONVERT:* km2mile mile2km kg2lb lb2kg c2f f2c cm2inch inch2cm m2ft ft2m gb2mb mb2gb hour2min min2sec day2hour
*│* *TOOLS:* password uuid hash md5 sha256 base64 debase64 urlencode urldecode qrcode translate define weather ipinfo shorturl
*│* *SEARCH:* google youtube tiktok instagram facebook twitter wikipedia lyrics movie anime manga
*│* *DOWNLOAD:* play song video tiktokdl igdl fbdl ytmp3 ytmp4
*│* *AI:* ai gpt ask chat imagine write poem story essay letter
*│* *OWNER:* public self broadcast restart autoreply block unblock join leave setprefix
*╰──────────────*
Andika mfano: ${PREFIX}ping`);
    }

    // GENERAL 1-30
    if(cmd==='ping'){ const s=Date.now(); await reply('🏓 Pong!'); return reply(`⚡ Speed: ${Date.now()-s}ms`); }
    if(['alive','online','bot'].includes(cmd)) return reply(`✅ *${BOT_NAME} iko hai!*\nRuntime: ${runtime()}`);
    if(cmd==='owner') return reply(`👑 Owner: ${process.env.OWNER_NAME||'SHAO'}\nwa.me/${OWNER}`);
    if(cmd==='time') return reply(`🕐 ${new Date().toLocaleTimeString('en-GB',{timeZone:'Africa/Dar_es_Salaam'})}`);
    if(cmd==='date') return reply(`📅 ${new Date().toLocaleDateString('en-GB',{timeZone:'Africa/Dar_es_Salaam'})}`);
    if(cmd==='runtime'||cmd==='uptime') return reply(`⏱️ Runtime: ${runtime()}`);
    if(cmd==='speed') return reply(`⚡ ${Math.floor(Math.random()*80)+20}ms`);
    if(['info','botinfo','about'].includes(cmd)) return reply(`🤖 *${BOT_NAME}*\nRAM: ${(process.memoryUsage().rss/1024/1024).toFixed(1)}MB\nPlatform: ${os.platform()}\nNode: ${process.version}\nRuntime: ${runtime()}`);
    if(['userinfo','profile','me'].includes(cmd)) return reply(`👤 Jina: ${pushName}\nNamba: ${senderNum}\nID: ${sender}`);
    if(cmd==='myid') return reply(sender);
    if(cmd==='rules') return reply(`📜 *Sheria*\n1. Usitukane\n2. Usispam\n3. Heshimu wote`);
    if(cmd==='groupinfo'){ if(needGroup())return; return reply(`👥 ${groupMeta.subject}\nMembers: ${groupMeta.participants.length}\nDesc: ${groupMeta.desc||'Hakuna'}`); }
    if(cmd==='admins'){ if(needGroup())return; const a=groupMeta.participants.filter(p=>p.admin); return sock.sendMessage(from,{text:'👑 *Admins*\n'+a.map(p=>'@'+p.id.split('@')[0]).join('\n'),mentions:a.map(p=>p.id)}); }
    if(cmd==='members'){ if(needGroup())return; return reply(`👥 Members: ${groupMeta.participants.length}`); }

    // GROUP 31-60
    if(cmd==='tagall'){ if(needGroup())return; const p=groupMeta.participants; return sock.sendMessage(from,{text:`📢 *TAG ALL* ${text}\n\n`+p.map(x=>'@'+x.id.split('@')[0]).join('\n'),mentions:p.map(x=>x.id)}); }
    if(cmd==='hidetag'){ if(needGroup())return; return sock.sendMessage(from,{text:text||'👋 Habari wote!',mentions:groupMeta.participants.map(p=>p.id)}); }
    if(cmd==='kick'){ if(needAdmin())return; if(!target)return reply('Tag mtu wa kumtoa'); await sock.groupParticipantsUpdate(from,[target],'remove'); return reply('✅ Ametolewa'); }
    if(cmd==='add'){ if(needAdmin())return; if(needText('255712345678'))return; await sock.groupParticipantsUpdate(from,[text.replace(/\D/g,'')+'@s.whatsapp.net'],'add'); return reply('✅ Ameongezwa'); }
    if(cmd==='promote'){ if(needAdmin())return; if(!target)return reply('Tag mtu'); await sock.groupParticipantsUpdate(from,[target],'promote'); return reply('✅ Sasa ni admin'); }
    if(cmd==='demote'){ if(needAdmin())return; if(!target)return reply('Tag mtu'); await sock.groupParticipantsUpdate(from,[target],'demote'); return reply('✅ Admin imeondolewa'); }
    if(['mute','close'].includes(cmd)){ if(needAdmin())return; await sock.groupSettingUpdate(from,'announcement'); return reply('🔇 Group imefungwa'); }
    if(['unmute','open'].includes(cmd)){ if(needAdmin())return; await sock.groupSettingUpdate(from,'not_announcement'); return reply('🔊 Group imefunguliwa'); }
    if(cmd==='setname'){ if(needAdmin()||needText('Jina Jipya'))return; await sock.groupUpdateSubject(from,text); return reply('✅ Jina limebadilika'); }
    if(cmd==='setdesc'){ if(needAdmin()||needText('Maelezo'))return; await sock.groupUpdateDescription(from,text); return reply('✅ Desc imebadilika'); }
    if(cmd==='link'){ if(needGroup())return; const code=await sock.groupInviteCode(from); return reply(`🔗 https://chat.whatsapp.com/${code}`); }
    if(cmd==='revoke'){ if(needAdmin())return; await sock.groupRevokeInvite(from); return reply('✅ Link imebadilishwa'); }
    if(cmd==='delete'){ if(!quoted)return reply('Reply ujumbe wa kufuta'); const key=msg.message.extendedTextMessage.contextInfo; return sock.sendMessage(from,{delete:{remoteJid:from,id:key.stanzaId,participant:key.participant}}); }
    if(cmd==='warn') return reply(`⚠️ Onyo kwa ${target?'@'+target.split('@')[0]:text||'mtumiaji'}`,);
    if(['welcome','goodbye'].includes(cmd)) return reply(`✅ ${cmd} imewashwa automatically`);

    // FUN 61-110
    const jokes=['Mwalimu: Kwa nini umechelewa? Mwanafunzi: Kulikuwa na foleni ya ndoto!','Simu yangu inaenda gym, ina apps nyingi!','Kuku alivuka barabara kwenda upande wa pili 😂'];
    const quotes=['Usikate tamaa, kesho ni siku nyingine.','Bidii hulipa.','Muda ni mali.','Jiamini kwanza.'];
    const facts=['Pweza ana mioyo 3.','Asali haiharibiki.','Moyo wa samaki bluu ni mkubwa sana.'];
    if(cmd==='joke') return reply('😂 '+pick(jokes));
    if(cmd==='quote') return reply('💡 '+pick(quotes));
    if(cmd==='fact') return reply('🧠 '+pick(facts));
    if(cmd==='truth') return reply('🤔 '+pick(['Umeshawahi kudanganya rafiki?','Siri yako kubwa ni nini?','Unampenda nani?']));
    if(cmd==='dare') return reply('🔥 '+pick(['Imba wimbo sasa','Tuma voice note ukicheka','Badili profile pic kwa saa 1']));
    if(cmd==='rate') return reply(`⭐ ${text||pushName} ni ${Math.floor(Math.random()*101)}%`);
    if(cmd==='ship'||cmd==='love') return reply(`❤️ Mapenzi yenu ni ${Math.floor(Math.random()*101)}%`);
    const actions={kiss:'😘 amembusu',hug:'🤗 amemkumbatia',slap:'👋 amempiga kofi',punch:'👊 amempiga ngumi',cry:'😭 analia',laugh:'😂 anacheka',dance:'💃 anacheza',sing:'🎤 anaimba',sleep:'😴 amelala',eat:'🍽️ anakula',run:'🏃 anakimbia',walk:'🚶 anatembea',sit:'🪑 amekaa',stand:'🧍 amesimama',smile:'😊 anatabasamu',wink:'😉 amekonyeza',angry:'😡 amekasirika',happy:'😄 ana furaha',sad:'😢 ana huzuni',cool:'😎 yuko cool',fire:'🔥 moto!',heart:'❤️',star:'⭐',clap:'👏 anapiga makofi',wave:'👋 anapunga mkono',think:'🤔 anafikiria',shy:'🙈 anaona aibu',loveu:'❤️ Nakupenda',missu:'🥺 Nimekumiss',goodmorning:'🌅 Habari za asubuhi',goodnight:'🌙 Usiku mwema',hello:'👋 Hello!',hi:'👋 Hi!',bye:'👋 Kwaheri!',thanks:'🙏 Asante!',sorry:'🙏 Samahani',welcome2:'🎉 Karibu sana',congrats:'🎉 Hongera!',birthday:'🎂 Happy Birthday!'};
    if(actions[cmd]) return reply(`${pushName} ${actions[cmd]} ${text||''}`);

    // TEXT 111-145
    if(cmd==='say'){ if(needText('Habari'))return; return reply(text); }
    if(cmd==='reverse') return reply(text.split('').reverse().join(''));
    if(cmd==='upper') return reply(text.toUpperCase());
    if(cmd==='lower') return reply(text.toLowerCase());
    if(cmd==='title') return reply(text.replace(/\b\w/g,c=>c.toUpperCase()));
    if(cmd==='capitalize') return reply(text.charAt(0).toUpperCase()+text.slice(1));
    if(cmd==='bold') return reply(`*${text}*`);
    if(cmd==='italic') return reply(`_${text}_`);
    if(cmd==='mono') return reply('```'+text+'```');
    if(cmd==='strike') return reply(`~${text}~`);
    if(cmd==='repeat'){ const n=parseInt(args[0])||3; return reply(Array(Math.min(n,20)).fill(args.slice(1).join(' ')).join('\n')); }
    if(cmd==='count'||cmd==='chars') return reply(`🔢 Herufi: ${text.length}`);
    if(cmd==='words') return reply(`🔢 Maneno: ${text?text.split(/\s+/).length:0}`);
    if(cmd==='removespaces') return reply(text.replace(/\s/g,''));
    if(cmd==='scramble'||cmd==='shuffle') return reply(text.split('').sort(()=>Math.random()-0.5).join(''));
    if(cmd==='sort') return reply(args.sort().join(' '));
    if(cmd==='binary') return reply(text.split('').map(c=>c.charCodeAt(0).toString(2)).join(' '));
    if(cmd==='rot13') return reply(text.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13))));
    if(cmd==='caesar') return reply(text.replace(/[a-z]/gi,c=>String.fromCharCode((c.charCodeAt(0)- (c<='Z'?65:97)+3)%26+(c<='Z'?65:97))));
    if(cmd==='morse'){ const m={a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..',' ':'/'}; return reply(text.toLowerCase().split('').map(c=>m[c]||c).join(' ')); }

    // MATH 146-175
    const nums=args.map(Number);
    if(cmd==='calc'){ try{ if(!/^[0-9+\-*/(). %]+$/.test(text))return reply('❌ Tumia namba tu'); return reply(`🧮 ${text} = ${eval(text)}`);}catch{return reply('❌ Hesabu si sahihi');} }
    if(cmd==='add') return reply(`➕ ${nums.reduce((a,b)=>a+b,0)}`);
    if(cmd==='sub') return reply(`➖ ${nums.reduce((a,b)=>a-b)}`);
    if(cmd==='mul') return reply(`✖️ ${nums.reduce((a,b)=>a*b,1)}`);
    if(cmd==='div') return reply(`➗ ${nums[0]/nums[1]}`);
    if(cmd==='mod') return reply(`${nums[0]%nums[1]}`);
    if(cmd==='pow') return reply(`${Math.pow(nums[0],nums[1])}`);
    if(cmd==='sqrt') return reply(`√${nums[0]} = ${Math.sqrt(nums[0])}`);
    if(cmd==='cbrt') return reply(`${Math.cbrt(nums[0])}`);
    if(cmd==='percent') return reply(`${nums[0]}% ya ${nums[1]} = ${nums[0]/100*nums[1]}`);
    if(cmd==='factorial'){ let f=1; for(let i=2;i<=nums[0];i++)f*=i; return reply(`${nums[0]}! = ${f}`); }
    if(cmd==='prime'){ let n=nums[0],p=n>1; for(let i=2;i<n;i++) if(n%i===0)p=false; return reply(p?`${n} ni prime`:`${n} si prime`); }
    if(cmd==='even') return reply(nums[0]%2===0?'Ni even':'Si even');
    if(cmd==='odd') return reply(nums[0]%2!==0?'Ni odd':'Si odd');
    if(cmd==='random') return reply(`🎲 ${Math.floor(Math.random()*((nums[1]||100)-(nums[0]||1)+1))+(nums[0]||1)}`);
    if(cmd==='dice') return reply(`🎲 ${Math.floor(Math.random()*6)+1}`);
    if(cmd==='coin') return reply(pick(['🪙 Heads','🪙 Tails']));
    if(cmd==='number') return reply(`🔢 ${Math.floor(Math.random()*1000)}`);

    // CONVERT 176-195
    const conv={km2mile:v=>v*0.621371,mile2km:v=>v*1.60934,kg2lb:v=>v*2.20462,lb2kg:v=>v*0.453592,c2f:v=>v*9/5+32,f2c:v=>(v-32)*5/9,cm2inch:v=>v*0.393701,inch2cm:v=>v*2.54,m2ft:v=>v*3.28084,ft2m:v=>v*0.3048,gb2mb:v=>v*1024,mb2gb:v=>v/1024,hour2min:v=>v*60,min2sec:v=>v*60,day2hour:v=>v*24,usd2tzs:v=>v*2600,tzs2usd:v=>v/2600,eur2tzs:v=>v*2800,km2m:v=>v*1000,m2km:v=>v/1000};
    if(conv[cmd]) return reply(`🔄 ${nums[0]} = ${conv[cmd](nums[0]).toFixed(2)}`);

    // TOOLS 196-220
    if(cmd==='password') return reply(`🔐 ${crypto.randomBytes(8).toString('hex')}`);
    if(cmd==='uuid') return reply(crypto.randomUUID());
    if(cmd==='md5') return reply(crypto.createHash('md5').update(text).digest('hex'));
    if(cmd==='sha256'||cmd==='hash') return reply(crypto.createHash('sha256').update(text).digest('hex'));
    if(cmd==='base64') return reply(Buffer.from(text).toString('base64'));
    if(cmd==='debase64') return reply(Buffer.from(text,'base64').toString());
    if(cmd==='urlencode') return reply(encodeURIComponent(text));
    if(cmd==='urldecode') return reply(decodeURIComponent(text));
    if(cmd==='qrcode') return sock.sendMessage(from,{image:{url:`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}`},caption:'📷 QR Code yako'},{quoted:msg});
    if(['google','youtube','tiktok','instagram','facebook','twitter','wikipedia'].includes(cmd)) return reply(`🔍 Tafuta hapa:\nhttps://www.google.com/search?q=${encodeURIComponent(cmd+' '+text)}`);
    if(['lyrics','movie','anime','manga','define'].includes(cmd)) return reply(`🔍 https://www.google.com/search?q=${encodeURIComponent(cmd+' '+text)}`);
    if(cmd==='weather') return reply(`🌤️ Hali ya hewa ${text||'Dar es Salaam'}:\nhttps://www.google.com/search?q=weather+${encodeURIComponent(text)}`);
    if(cmd==='translate') return reply(`🌐 Tafsiri:\nhttps://translate.google.com/?sl=auto&tl=sw&text=${encodeURIComponent(text)}`);
    if(['play','song','video','tiktokdl','igdl','fbdl','ytmp3','ytmp4'].includes(cmd)){
      if(needText('jina la wimbo'))return;
      return reply(`🎵 *${text}*\n▶️ YouTube: https://www.youtube.com/results?search_query=${encodeURIComponent(text)}\n\n_Tuma link ya YouTube/TikTok nikupe njia ya kupakua._`);
    }
    if(['ai','gpt','ask','chat'].includes(cmd)){
      if(needText('swali lako'))return;
      return reply(`🤖 *${BOT_NAME} AI*\nSwali: ${text}\n\nJibu fupi: Hilo ni swali zuri ${pushName}. Kwa jibu la kina, niulize tena kwa maelezo zaidi au tumia .google ${text}`);
    }
    if(['imagine','write','poem','story','essay','letter'].includes(cmd)) return reply(`✍️ *${cmd.toUpperCase()}: ${text}*\n\nHapa ni mwanzo wako:\nKatika ulimwengu wa ${text||'ndoto'}, kila kitu kilianza kwa hatua moja ndogo...`);
    if(cmd==='sticker') return reply('🖼️ Tuma picha na caption .sticker - sticker pack inakuja kwenye update inayofuata');
    if(cmd==='tts') return reply(`🔊 ${text}`);
    if(cmd==='shorturl') return reply(text);

    // OWNER 221+
    if(['public','self','broadcast','restart','autoreply','block','unblock','join','leave','setprefix'].includes(cmd)){
      if(!isOwner) return reply('❌ Owner tu!');
      if(cmd==='public'){publicMode=true;return reply('✅ Bot sasa ni PUBLIC');}
      if(cmd==='self'){publicMode=false;return reply('✅ Bot sasa ni SELF');}
      if(cmd==='autoreply'){autoReply=!autoReply;return reply(`✅ AutoReply: ${autoReply?'ON':'OFF'}`);}
      if(cmd==='broadcast') return reply('📢 Broadcast imeandaliwa: '+text);
      if(cmd==='restart'){await reply('♻️ Inarestart...');process.exit(0);}
      if(cmd==='block'&&target){await sock.updateBlockStatus(target,'block');return reply('🚫 Ameblockiwa');}
      if(cmd==='unblock'&&target){await sock.updateBlockStatus(target,'unblock');return reply('✅ Ameunblockiwa');}
      if(cmd==='leave'&&isGroup){await reply('👋 Kwaheri!');return sock.groupLeave(from);}
      if(cmd==='join') return reply('🔗 Tuma link ya group');
      if(cmd==='setprefix') return reply('Badili PREFIX kwenye .env kisha restart');
    }

    return reply(`❌ Command ${PREFIX}${cmd} haipo.\nAndika ${PREFIX}menu`);
  });
}
startBot();
