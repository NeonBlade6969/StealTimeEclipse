const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { resolveMember } = require('../../utils/moderation');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

async function submitReport(guild, reporter, targetInput, reason) {
    const guilds = readJson('guilds.json', {});
    const reportChannelId = guilds[guild.id]?.reportChannelId;
    if (!reportChannelId) return { error: 'Reporting is not configured yet. Staff must run `!report setup <#channel>`.' };

    const reportChannel = guild.channels.cache.get(reportChannelId);
    if (!reportChannel) return { error: 'Configured report channel no longer exists.' };

    const target = await resolveMember(guild, targetInput);
    if (!target) return { error: 'Could not find that user.' };

    const data = readJson('reports.json', {});
    if (!data[guild.id]) data[guild.id] = [];
    const reportId = data[guild.id].length + 1;
    data[guild.id].unshift({
        id: reportId,
        reporterId: reporter.id,
        targetId: target.id,
        targetTag: target.user.tag,
        reason,
        status: 'open',
        timestamp: Date.now()
    });
    writeJson('reports.json', data);

    const onDuty = guilds[guild.id]?.onDutyStaff || [];
    const ping = onDuty.length > 0 ? onDuty.map((id) => `<@${id}>`).join(' ') : '';

    await reportChannel.send({
        content: ping || undefined,
        embeds: [
            createEmbed({
                title: `🚨 New Report #${reportId}`,
                color: config.colors.danger,
                fields: [
                    { name: 'Reported User', value: `${target} (\`${target.user.tag}\`)`, inline: true },
                    { name: 'Reported By', value: `${reporter}`, inline: true },
                    { name: 'Status', value: 'OPEN', inline: true },
                    { name: 'Reason', value: reason, inline: false }
                ]
            })
        ]
    });

    return { embed: successEmbed('Report Submitted', `Your report (#${reportId}) has been sent privately to staff.`) };
}

module.exports = {
    name: 'report',
    description: 'Privately report a user to staff or configure the report channel',
    data: new SlashCommandBuilder()
        .setName('report')
        .setDescription('Privately report a user to staff or configure the report channel')
        .addSubcommand((sub) =>
            sub
                .setName('user')
                .setDescription('Report a member to staff')
                .addUserOption((opt) => opt.setName('target').setDescription('User to report').setRequired(true))
                .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the report').setRequired(true))
        )
        .addSubcommand((sub) =>
            sub
                .setName('setup')
                .setDescription('Set the staff report alert channel (Admin only)')
                .addChannelOption((opt) => opt.setName('channel').setDescription('Report alert channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
        ),

    async executeSlash(interaction) {
        const sub = interaction.options.getSubcommand();
        if (sub === 'setup') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
                return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
            }
            const channel = interaction.options.getChannel('channel', true);
            const guilds = readJson('guilds.json', {});
            if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
            guilds[interaction.guild.id].reportChannelId = channel.id;
            writeJson('guilds.json', guilds);
            return replyAuto(interaction, { embeds: [successEmbed('Report Channel Set', `Reports will be sent to ${channel}.`)] }, 15000);
        }

        const target = interaction.options.getUser('target', true);
        const reason = interaction.options.getString('reason', true);
        const result = await submitReport(interaction.guild, interaction.user, target.id, reason);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed], ephemeral: true });
    },

    async executePrefix(message, args) {
        if (args[0]?.toLowerCase() === 'setup') {
            if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
                return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 5000);
            }
            const channel = message.guild.channels.cache.get(args[1]?.replace(/[<#>]/g, ''));
            if (!channel || channel.type !== ChannelType.GuildText) {
                return replyAuto(message, { embeds: [errorEmbed('Usage: `!report setup <#channel>`')] }, 15000);
            }
            const guilds = readJson('guilds.json', {});
            if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
            guilds[message.guild.id].reportChannelId = channel.id;
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Report Channel Set', `Reports will be sent to ${channel}.`)] }, 15000);
        }

        if (args.length < 2) {
            await message.delete().catch(() => {});
            return replyAuto(message.channel, { embeds: [errorEmbed('Usage: `!report <@user> <reason>`')] }, 5000).catch(() => {});
        }
        await message.delete().catch(() => {});
        const result = await submitReport(message.guild, message.author, args[0], args.slice(1).join(' '));
        const sent = await message.channel.send({ embeds: [result.error ? errorEmbed(result.error) : result.embed] }).catch(() => null);
        if (sent) setTimeout(() => sent.delete().catch(() => {}), 5000);
    }
};
