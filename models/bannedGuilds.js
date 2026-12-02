const mongoose = require('mongoose');

const bndGldSchema = new mongoose.Schema({
    bannedGuildID: { type: String, required: true },
    reason: { type: String, required: true}
});

module.exports = mongoose.model('bannedGuilds', bndGldSchema);