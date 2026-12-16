const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

async function setupVerify(guild, member, channel, role) {
    if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        return { error: 'Only administrators can set up verification.' };
    }
    const guilds = readJson('guilds.json', {});
    if (!guilds[guild.id]) guilds[guild.id] = {};
    guilds[guild.id].verify = { channelId: channel.id, roleId: role.id };
    writeJson('guilds.json', guilds);

    const embed = createEmbed({
        title: `Verify in ${guild.name}`,
        description: 'Click the **Verify** button below to gain access to the server!',
        color: config.colors.success
    });
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('verify_button')
            .setLabel('Verify')
            .setStyle(ButtonStyle.Success)
            .setEmoji('✅')
    );

    await channel.send({ embeds: [embed], components: [row] });
    return { embed: successEmbed('Verification Configured', `Posted verification prompt in ${channel} for role ${role}.`) };
}

module.exports = {
    name: 'verify',
    description: 'Set up the server verification prompt',
    data: new SlashCommandBuilder()
        .setName('verify')
        .setDescription('Set up the server verification prompt')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand((sub) =>
            sub
                .setName('setup')
                .setDescription('Post a verification button in a channel')
                .addChannelOption((opt) => opt.setName('channel').setDescription('Verification channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
                .addRoleOption((opt) => opt.setName('role').setDescription('Verified role').setRequired(true))
        ),

    async executeSlash(interaction) {
        const channel = interaction.options.getChannel('channel', true);
        const role = interaction.options.getRole('role', true);
        const result = await setupVerify(interaction.guild, interaction.member, channel, role);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed], ephemeral: true });
    },

    async executePrefix(message, args) {
        if (args[0]?.toLowerCase() !== 'setup' || args.length < 3) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!verify setup <#channel> <@verified-role>`')] }, 15000);
        }
        const channel = message.guild.channels.cache.get(args[1].replace(/[<#>]/g, ''));
        const role = message.guild.roles.cache.get(args[2].replace(/[<@&>]/g, ''));
        if (!channel || !role) {
            return replyAuto(message, { embeds: [errorEmbed('Please provide a valid channel and role.')] }, 15000);
        }
        const result = await setupVerify(message.guild, message.member, channel, role);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
