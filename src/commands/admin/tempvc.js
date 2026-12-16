const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { parseDuration } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function setupTempVc(guild, member, categoryId, nameTemplate, userLimit, durationInput) {
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return { error: 'You need the **Manage Channels** permission.' };
    }

    const category = guild.channels.cache.get(categoryId.replace(/[<#>]/g, ''));
    if (!category || category.type !== ChannelType.GuildCategory) {
        return { error: 'Please provide a valid category ID.' };
    }

    const parsed = durationInput ? parseDuration(durationInput, 7 * 24 * 60 * 60 * 1000) : null;
    if (durationInput && !parsed) {
        return { error: 'Invalid duration. Example: `1m`, `1h`, `1d`.' };
    }

    const hub = await guild.channels.create({
        name: '➕ Join to Create VC',
        type: ChannelType.GuildVoice,
        parent: category.id
    });

    const guilds = readJson('guilds.json', {});
    if (!guilds[guild.id]) guilds[guild.id] = {};
    guilds[guild.id].tempvc = {
        hubChannelId: hub.id,
        categoryId: category.id,
        nameTemplate: nameTemplate || "{user}'s VC",
        userLimit: Number(userLimit) || 0,
        durationMs: parsed ? parsed.ms : 0
    };
    writeJson('guilds.json', guilds);

    return {
        embed: successEmbed(
            'Temp VC Configured',
            `Created hub voice channel ${hub} under **${category.name}**.\nTemplate: \`${guilds[guild.id].tempvc.nameTemplate}\` | Limit: **${guilds[guild.id].tempvc.userLimit || 'Unlimited'}** | Max Duration: **${parsed ? parsed.label : 'Until empty'}**`
        )
    };
}

module.exports = {
    name: 'tempvc',
    description: 'Create a Join-to-Create temporary voice channel hub',
    data: new SlashCommandBuilder()
        .setName('tempvc')
        .setDescription('Create a Join-to-Create temporary voice channel hub')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addChannelOption((opt) => opt.setName('category').setDescription('Category for temp VCs').addChannelTypes(ChannelType.GuildCategory).setRequired(true))
        .addStringOption((opt) => opt.setName('name').setDescription('Channel name template (use {user})'))
        .addIntegerOption((opt) => opt.setName('limit').setDescription('User limit (0 = unlimited)').setMinValue(0).setMaxValue(99))
        .addStringOption((opt) => opt.setName('duration').setDescription('Max duration (e.g. 1h, 1d)')),

    async executeSlash(interaction) {
        const category = interaction.options.getChannel('category', true);
        const name = interaction.options.getString('name');
        const limit = interaction.options.getInteger('limit');
        const duration = interaction.options.getString('duration');
        const result = await setupTempVc(interaction.guild, interaction.member, category.id, name, limit, duration);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        const parts = args.join(' ').split('|').map((s) => s.trim());
        if (!parts[0]) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!tempvc <categoryId> | [name] | [limit] | [duration]`')] }, 15000);
        }
        const result = await setupTempVc(message.guild, message.member, parts[0], parts[1], parts[2], parts[3]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
