const fs = require('fs');
const path = require('path');

function loadCommands(client) {
    client.commands = new Map();
    client.aliases = new Map();
    client.slashData = [];

    const commandsDir = path.join(__dirname, '..', 'commands');
    if (!fs.existsSync(commandsDir)) return;

    const folders = fs.readdirSync(commandsDir);
    for (const folder of folders) {
        const folderPath = path.join(commandsDir, folder);
        if (!fs.statSync(folderPath).isDirectory()) continue;

        const files = fs.readdirSync(folderPath).filter((file) => file.endsWith('.js'));
        for (const file of files) {
            const command = require(path.join(folderPath, file));
            if (!command.name) continue;

            client.commands.set(command.name, command);
            if (Array.isArray(command.aliases)) {
                for (const alias of command.aliases) {
                    client.aliases.set(alias, command.name);
                }
            }
            if (command.data) {
                client.slashData.push(command.data.toJSON());
            }
        }
    }
}

module.exports = { loadCommands };
