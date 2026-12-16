require('dotenv').config();

module.exports = {
    token: process.env.BOT_TOKEN,
    clientId: process.env.CLIENT_ID,
    publicKey: process.env.PUBLIC_KEY,
    clientSecret: process.env.CLIENT_SECRET,
    prefix: process.env.PREFIX || '!',
    botName: 'Steal Time: Eclipse',
    swordDropChannelId: process.env.SWORD_DROP_CHANNEL_ID || '1582865645656346664',
    apiPort: Number(process.env.API_PORT) || 3000,
    apiSecret: process.env.API_SECRET || 'ste-eclipse-secret',
    colors: {
        primary: 0x7c3aed,
        success: 0x22c55e,
        warning: 0xf59e0b,
        danger: 0xef4444,
        info: 0x3b82f6
    }
};
