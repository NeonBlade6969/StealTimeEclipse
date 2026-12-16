const fs = require('fs');
const path = require('path');

function loadEvents(client) {
    const eventsDir = path.join(__dirname, '..', 'events');
    if (!fs.existsSync(eventsDir)) return;

    const files = fs.readdirSync(eventsDir).filter((file) => file.endsWith('.js'));
    for (const file of files) {
        const event = require(path.join(eventsDir, file));
        if (!event.name || !event.execute) continue;

        if (event.once) {
            client.once(event.name, (...args) => event.execute(...args, client));
        } else {
            client.on(event.name, (...args) => event.execute(...args, client));
        }
    }
}

module.exports = { loadEvents };
