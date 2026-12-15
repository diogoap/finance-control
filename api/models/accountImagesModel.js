'use strict';

var mongoose = require('mongoose');
var Schema = mongoose.Schema;

// Uploaded account logos live apart from the account itself, because accounts
// are copied into every expense, income, transfer and loan the API returns.
var accountImageSchema = new Schema({
	account_id: { type: String, required: true, unique: true },
	user_id: { type: String, required: true },
	contentType: { type: String, required: true },
	data: { type: Buffer, required: true },
	// Short hash of `data`; also stored on the account as `imageVersion`
	version: { type: String, required: true },
	updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AccountImage', accountImageSchema);
