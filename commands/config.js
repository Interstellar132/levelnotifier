const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType } = require('discord.js');
const guildConfig = require('../models/guildConfig');
const userInfo = require('../models/userInfo');
const bannedGuilds = require('../models/bannedGuilds');

module.exports = {
    data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Server configuration.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
        subcommand
        .setName('setup')
        .setDescription('Change settings for this server.')
        .addChannelOption(option =>
            option.setName('channel')
            .setDescription('The channel the announcement gets sent to.')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
        .addRoleOption(option =>
            option.setName('role')
            .setDescription('The role that gets tagged in the announcement message.')
            .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('message')
            .setDescription('The message for the announcement.')
        )
    )
    .addSubcommand(subcommand =>
        subcommand
        .setName('view')
        .setDescription('View the current settings for this server.')
    )
    .addSubcommand(subcommand =>
        subcommand
        .setName('addprofile')
        .setDescription('Adds a profile. Not case sensitive. Must match Geometry Dash username.')
        .addStringOption(option =>
            option.setName('username')
            .setDescription('The Geometry Dash Username.')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
        subcommand
        .setName('removeprofile')
        .setDescription('Removes a profile. Requires the Account and Player IDs.')
        .addStringOption(option =>
            option.setName('accountid')
            .setDescription('The Geometry Dash Account ID, different from Player ID.')
            .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('playerid')
            .setDescription('The Geometry Dash Player ID, different from Account ID.')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
        subcommand.setName('removeconfig')
        .setDescription('Reset the settings for this server.')
    )
    .addSubcommand(subcommand =>
        subcommand.setName('clearplayers')
        .setDescription('Clears all players set for this server.')
    ),


    async execute(interaction) {
        const guildID = interaction.guild.id;
        const subcommand = interaction.options.getSubcommand();

        try {

            if (subcommand === 'setup') {
                const checkIfBanned = interaction.guild.id;
                const isBanned = await bannedGuilds.findOne({ bannedGuildID: checkIfBanned });

                if (isBanned) {
                    return interaction.reply({
                        content: `This server has been banned from Level Notifier. Contact Interstellar for more information.`,
                        ephemeral: true
                    });
                }
                
                const channelID = interaction.options.getChannel('channel').id;
                const channelName = interaction.options.getChannel('channel').name;
                const role = interaction.options.getRole('role');
                const roleID = role?.id ?? null;
                const message = interaction.options.getString('message') ?? 'There is a new level!';

                await guildConfig.findOneAndUpdate(
                    { guildID },
                    { channelID, channelName, roleID, message },
                    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
                )
                 return interaction.reply({
                    content: `Server settings saved.`,
                    ephemeral: true
                 })
            }

            if (subcommand === 'view') {
                const findSrvrConfig = await guildConfig.find({ guildID })
                const serverImage = interaction.guild.iconURL();

                if (!findSrvrConfig.length) {
                    await interaction.reply({
                        content: `Server settings not set up. Do \`/config setup\` to set the settings.`,
                        ephemeral: true
                    })
                }
                const configCard = findSrvrConfig.map(entry => new EmbedBuilder()
            .setTitle(`${interaction.guild.name}'s settings`)
            .setThumbnail(serverImage)
            .setColor('#1c99ff')
            .addFields(
                { name: 'Channel', value: `<#${entry.channelID}>`, inline: false },
                { name: 'Role', value: `<@&${entry.roleID}>`, inline: false },
                { name: 'Message', value: entry.message, inline: false }
            )
            .setFooter({
                text: `Rerun /config setup to change these settings.`
            })
            .setTimestamp());

            return interaction.reply({
                embeds: configCard,
                ephemeral: true
            })
            }

            if (subcommand === 'addprofile') {
                const accToSearch = interaction.options.getString('username');

                const gdusrendpoint = 'https://www.boomlings.com/database/getGJUsers20.php';

                async function searchUser(username) {
                    if (!username || !username.trim()) {
                        throw new Error('Invalid Username field')
                    }

                    const body = new URLSearchParams({
                        secret: 'Wmfd2893gb7',
                        gameVersion: '22',
                        binaryVersion: '51',
                        gdw: '0',
                        str: username.trim(),
                        page: '0',
                        total: '0'
                    });

                    const response = await fetch(gdusrendpoint, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                            'User-Agent': ''
                        },
                        body: body.toString()
                    });

                    if (!response.ok) {
                        throw new Error(`gd returned http ${response.status}`);
                    }

                    const resText = await response.text();

                    if (!resText || resText.trim() === '-1') {
                        return null;
                    }

                    const userData = resText.split('#')[0];

                    if (!userData) {
                        return null;
                    }
                    const values = userData.split(':');
                    const user = {};

                    for (let i = 0; i < values.length - 1; i += 2) {
                        user[values[i]] = values[i + 1];
                    }

                    if (!user['1'] || !user['2']) {
                        return null;
                    }

                    return {
                        username: user['1'],
                        playerID: user['2'],
                        accountID: user['16']
                    };
                }

                const usr = await searchUser(accToSearch);

                if (!usr) {
                    return interaction.reply({
                        content: `Geometry Dash profile not found.`,
                        ephemeral: true
                    })
                }

                const accountID = usr.accountID;
                const playerID = usr.playerID;
                const accountName = usr.username;

                const doesExist = await userInfo.findOne({ guildID, playerID });

                if (doesExist) {
                    return interaction.reply({
                        content: `**${accountName}** has already been added.`,
                        ephemeral: true
                    })
                }

                const newEntry = new userInfo({
                    guildID,
                    accountID, 
                    playerID,
                    accountName
                })

                await newEntry.save();
                return interaction.reply({
                    content: `**${accountName}** has been added.`,
                    ephemeral: true
                })
            }

        if (subcommand === 'removeprofile') {
            const accountID = interaction.options.getString('accountid');
            const playerID = interaction.options.getString('playerid');

            const removeAcc = await userInfo.findOneAndDelete({ guildID, accountID, playerID });

            if (!removeAcc) {
                return interaction.reply({
                    content: `No account found.`,
                    ephemeral: true
                });
            }

            return interaction.reply({
                content: `Account has been removed.`,
                ephemeral: true
            });
        }

        if (subcommand === 'removeconfig') {
            const removeConfig = await guildConfig.findOneAndDelete({ guildID });

            if (!removeConfig) {
                return interaction.reply({
                    content: `Cannot delete non-existent settings.`,
                    ephemeral: true
                })
            }

            return interaction.reply({
                content: `Cleared settings for **${interaction.guild.name}**.`,
                ephemeral: true
            });
        }

        if (subcommand === 'clearplayers') {
            const clearPlayers = await userInfo.deleteMany({ guildID });

            // this piece doesnt work but vs code bothers me with the "value is never read" thing and i hate it
            if (clearPlayers.length === 0) {
                return interaction.reply({
                    content: `No players added for this server.`,
                    ephemeral: true
                });
            }

            return interaction.reply({
                content: `Cleared players for **${interaction.guild.name}**.`,
                ephemeral: true
            });
        }

        } catch (err) {
            console.error('there was an error with config setup', err);
            return interaction.reply({
                content: `Failed to save settings. Please try again later. If the problem persists, contact Interstellar.`,
                ephemeral: true
            })
        }
    }
}
