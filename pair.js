const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const readline = require('readline');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

async function startPair() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');
    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false
    });

    if (!sock.authState.creds.registered) {
        const phoneNumber = await question('Weka namba yako ya WhatsApp (mfano: 255670900022): ');
        const code = await sock.requestPairingCode(phoneNumber.trim());
        console.log(`\nPairing Code yako ni: ${code}\n`);
        console.log('Nenda WhatsApp > Linked Devices > Link with phone number > Weka code hiyo');
    }

    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', (update) => {
        const { connection } = update;
        if (connection === 'open') {
            console.log('✅ Umeunganishwa! Sasa run: npm start');
            process.exit(0);
        }
    });
}
startPair();
