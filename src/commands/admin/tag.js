const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
    name: 'tag',
    description: 'Manage auto-responder tags that detect keywords in chat',
    data: new SlashCommandBuilder()
        .setName('tag')
        .setDescription('Manage auto-responder tags that detect keywords in chat')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addSubcommand((sub) =>
            sub
                .setName('add')
                .setDescription('Add an auto-tag keyword and response')
                .addStringOption((opt) => opt.setName('keyword').setDescription('Phrase/keyword to detect').setRequired(true))
                .addStringOption((opt) => opt.setName('response').setDescription('Message to send (deletes after 10s)').setRequired(true))
        )
        .addSubcommand((sub) =>
            sub
                .setName('remove')
                .setDescription('Remove an auto-tag keyword')
                .addStringOption((opt) => opt.setName('keyword').setDescription('Keyword to remove').setRequired(true))
        )
        .addSubcommand((sub) => sub.setName('list').setDescription('List all configured auto-tags')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Messages** permission.')], ephemeral: true });
        }
        const sub = interaction.options.getSubcommand();
        const guilds = readJson('guilds.json', {});
        if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
        if (!Array.isArray(guilds[interaction.guild.id].tags)) guilds[interaction.guild.id].tags = [];

        if (sub === 'add') {
            const keyword = interaction.options.getString('keyword', true).trim();
            const response = interaction.options.getString('response', true).trim();
            guilds[interaction.guild.id].tags = guilds[interaction.guild.id].tags.filter((t) => t.keyword.toLowerCase() !== keyword.toLowerCase());
            guilds[interaction.guild.id].tags.push({ keyword, response });
            writeJson('guilds.json', guilds);
            return replyAuto(interaction, { embeds: [successEmbed('Tag Added', `When someone says \`${keyword}\`, I will reply (auto-deletes in 10s).`)] }, 15000);
        }

        if (sub === 'remove') {
            const keyword = interaction.options.getString('keyword', true).trim().toLowerCase();
            guilds[interaction.guild.id].tags = guilds[interaction.guild.id].tags.filter((t) => t.keyword.toLowerCase() !== keyword);
            writeJson('guilds.json', guilds);
            return replyAuto(interaction, { embeds: [successEmbed('Tag Removed', `Removed tag \`${keyword}\`.`)] }, 15000);
        }

        const tags = guilds[interaction.guild.id].tags;
        if (tags.length === 0) return replyAuto(interaction, { embeds: [errorEmbed('No tags configured.')], ephemeral: true });
        const lines = tags.map((t, i) => `**${i + 1}.** \`${t.keyword}\` → ${t.response}`);
        return interaction.reply({ embeds: [createEmbed({ title: 'Auto-Tags', description: lines.join('\n'), color: config.colors.info })] });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Messages** permission.')] }, 5000);
        }
        const sub = args[0]?.toLowerCase();
        const guilds = readJson('guilds.json', {});
        if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
        if (!Array.isArray(guilds[message.guild.id].tags)) guilds[message.guild.id].tags = [];

        if (sub === 'add') {
            const parts = args.slice(1).join(' ').split('|').map((s) => s.trim());
            if (!parts[0] || !parts[1]) {
                return replyAuto(message, { embeds: [errorEmbed('Usage: `!tag add <keyword> | <response>`')] }, 15000);
            }
            guilds[message.guild.id].tags = guilds[message.guild.id].tags.filter((t) => t.keyword.toLowerCase() !== parts[0].toLowerCase());
            guilds[message.guild.id].tags.push({ keyword: parts[0], response: parts[1] });
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Tag Added', `When someone says \`${parts[0]}\`, I will reply (auto-deletes in 10s).`)] }, 15000);
        }

        if (sub === 'remove') {
            const keyword = args.slice(1).join(' ').trim().toLowerCase();
            if (!keyword) return replyAuto(message, { embeds: [errorEmbed('Usage: `!tag remove <keyword>`')] }, 15000);
            guilds[message.guild.id].tags = guilds[message.guild.id].tags.filter((t) => t.keyword.toLowerCase() !== keyword);
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Tag Removed', `Removed tag \`${keyword}\`.`)] }, 15000);
        }

        if (sub === 'list') {
            const tags = guilds[message.guild.id].tags;
            if (tags.length === 0) return message.reply({ embeds: [errorEmbed('No tags configured.')] });
            const lines = tags.map((t, i) => `**${i + 1}.** \`${t.keyword}\` → ${t.response}`);
            return message.reply({ embeds: [createEmbed({ title: 'Auto-Tags', description: lines.join('\n'), color: config.colors.info })] });
        }

        return replyAuto(message, { embeds: [errorEmbed('Usage: `!tag <add|remove|list> ...`')] }, 15000);
    }
};
