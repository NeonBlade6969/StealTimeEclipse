const http = require('http');
const config = require('../config');
const { redeemDailyCode, sendSwordDropEmbed } = require('../utils/roblox');

function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', (chunk) => {
            data += chunk;
            if (data.length > 1e6) req.destroy();
        });
        req.on('end', () => {
            try {
                resolve(data ? JSON.parse(data) : {});
            } catch {
                reject(new Error('Invalid JSON'));
            }
        });
        req.on('error', reject);
    });
}

function sendJson(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
}

function startApiServer(client) {
    const server = http.createServer(async (req, res) => {
        if (req.method === 'GET' && req.url === '/health') {
            return sendJson(res, 200, { ok: true, bot: config.botName });
        }

        const auth = req.headers['x-api-secret'];
        if (auth !== config.apiSecret) {
            return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
        }

        if (req.method === 'POST' && req.url === '/api/roblox/redeem') {
            try {
                const body = await readBody(req);
                const result = redeemDailyCode(
                    body.code,
                    body.robloxUserId,
                    body.robloxUsername,
                    body.robloxDisplayName
                );
                return sendJson(res, result.ok ? 200 : 400, result);
            } catch {
                return sendJson(res, 400, { ok: false, error: 'Bad request' });
            }
        }

        if (req.method === 'POST' && req.url === '/api/roblox/sword-drop') {
            try {
                const body = await readBody(req);
                const result = await sendSwordDropEmbed(client, body);
                return sendJson(res, result.ok ? 200 : 400, result);
            } catch {
                return sendJson(res, 400, { ok: false, error: 'Bad request' });
            }
        }

        return sendJson(res, 404, { ok: false, error: 'Not found' });
    });

    server.listen(config.apiPort, () => {
        console.log(`Roblox API server listening on port ${config.apiPort}`);
    });

    return server;
}

module.exports = { startApiServer };
