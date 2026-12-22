'use strict';

var mongoose = require('mongoose');
var Schema = mongoose.Schema;

// A monthly expense or income (rent, energy, salary). The entries it creates
// keep its id in `recurring_id`, so later changes can be copied to them.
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
	user_id: String
});

module.exports = mongoose.model('Recurring', recurringSchema);
