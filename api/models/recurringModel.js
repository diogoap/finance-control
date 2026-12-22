'use strict';

var mongoose = require('mongoose');
var Schema = mongoose.Schema;

var lineSchema = new Schema({
	description: String,
	amount: Number,
	category_id: String,
	account_id: String,
	currency_id: String
}, { _id: false });

// A monthly expense or income (rent, energy, salary). The entries it creates
// keep its id in `recurring_id`, so later changes can be copied to them.
// With lines, account, category and currency are set per line, and the
// amount is their total, as on a split expense or income.
var recurringSchema = new Schema({
	type: String,
	description: String,
	day: Number,
	amount: { type: Number, default: 0 },
	scheduledPayment: { type: Boolean, default: false },
	category_id: String,
	account_id: String,
	currency_id: String,
	notes: String,
	user_id: String,
	detail: [lineSchema]
});

module.exports = mongoose.model('Recurring', recurringSchema);
