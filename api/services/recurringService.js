'use strict';

var Recurring = require('../models/recurringModel');
var Expenses = require('../models/expensesModel');
var Incomes = require('../models/incomesModel');
var Categories = require('../models/categoriesModel');
var Accounts = require('../models/accountsModel');
var Currencies = require('../models/currenciesModel');
var Validator = require('jsonschema').Validator;

var recurringSchema = {
    "description": "Recurring expense or income model validation",
    "type": "object",
    "properties": {
        "type": { "type": "string", "enum": ["Despesa", "Receita"] },
        "description": { "type": "string", "minLength": 3, "maxLength": 100 },
        "day": { "type": "integer", "minimum": 1, "maximum": 31 },
        "amount": { "type": "number", "minimum": 0, "exclusiveMinimum": true },
        "scheduledPayment": { "type": "boolean" },
        "category_id": { "type": "string", "minLength": 1 },
        "account_id": { "type": "string", "minLength": 1 },
        "currency_id": { "type": "string", "minLength": 1 },
        "notes": { "type": "string" },
        "user_id": { "type": "string" },
        "detail": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "description": { "type": "string", "minLength": 1, "maxLength": 100 },
                    "amount": { "type": "number", "minimum": 0, "exclusiveMinimum": true },
                    "category_id": { "type": "string", "minLength": 1 },
                    "account_id": { "type": "string", "minLength": 1 },
                    "currency_id": { "type": "string", "minLength": 1 }
                },
                "required": ["description", "amount", "category_id", "account_id", "currency_id"]
            }
        }
    },
    "required": ["type", "description", "day", "amount", "user_id"],
    "anyOf": [
        { "required": ["account_id", "category_id", "currency_id"] },
        {
            "properties": { "detail": { "minItems": 1 } },
            "required": ["detail"]
        }
    ]
};

var entryIdsSchema = { "type": "array", "items": { "type": "string", "pattern": "^[0-9a-fA-F]{24}$" } };

// First and last month to create entries for, as midnight UTC on any day of the month.
var monthRangeSchema = {
    "type": "object",
    "properties": {
        "from": { "type": "string", "format": "date-time" },
        "to": { "type": "string", "format": "date-time" }
    },
    "required": ["from", "to"]
};

var maxMonths = 120;

var entryTypes = {
    Despesa: { model: Expenses, doneStatus: 'Pago', doneAmountField: 'amountPaid' },
    Receita: { model: Incomes, doneStatus: 'Recebido', doneAmountField: 'amountReceived' }
};

// Everything the user edits. Each one is copied to the chosen entries when it changes.
var templateFields = ['description', 'day', 'amount', 'scheduledPayment', 'account_id', 'category_id', 'currency_id', 'notes', 'detail'];

// What a split entry gets from its lines: changing one of these on an entry
// split differently from the recurring item copies all of them (see applyChanges).
var moneyFields = ['amount', 'account_id', 'category_id', 'currency_id', 'detail'];

var lineFields = ['description', 'amount', 'account_id', 'category_id', 'currency_id'];

function validationErrors(value, schema) {
    return new Validator().validate(value, schema).errors;
}

function pickFields(source, fields) {
    var out = {};
    fields.forEach(function (field) {
        if (source[field] !== undefined) {
            out[field] = source[field];
        }
    });
    return out;
}

function pickTemplate(source) {
    var recurring = pickFields(source, templateFields);
    if (Array.isArray(recurring.detail)) {
        recurring.detail = recurring.detail.map(function (line) {
            return line != null && typeof line == 'object' ? pickFields(line, lineFields) : line;
        });
    }
    return recurring;
}

function isSplit(source) {
    return !!source.detail && source.detail.length > 0;
}

// With lines, the amount is their total and account, category and currency
// belong to each line, as on split expenses and incomes.
function withTotals(recurring) {
    if (Array.isArray(recurring.detail) && recurring.detail.length > 0) {
        recurring.amount = recurring.detail.reduce(function (total, line) {
            return total + (line != null && typeof line.amount == 'number' ? line.amount : 0);
        }, 0);
        delete recurring.account_id;
        delete recurring.category_id;
        delete recurring.currency_id;
    } else if (recurring.detail === undefined || Array.isArray(recurring.detail)) {
        recurring.detail = [];
    }
    return recurring;
}

// The same lines in any order give the same key.
function linesKey(detail) {
    return JSON.stringify((detail || []).map(function (line) {
        return JSON.stringify([line.description, line.amount, String(line.account_id || ''), String(line.category_id || ''), String(line.currency_id || '')]);
    }).sort());
}

function comparable(source, field) {
    if (field == 'notes') return source.notes || '';
    if (field == 'scheduledPayment') return !!source.scheduledPayment;
    if (field == 'detail') return linesKey(source.detail);
    if (field == 'account_id' || field == 'category_id' || field == 'currency_id') return source[field] || '';
    return source[field];
}

function changedFields(before, after) {
    return templateFields.filter(function (field) {
        return comparable(before, field) !== comparable(after, field);
    });
}

// Calendar days are stored as midnight UTC (see calendarDate.js). Shorter
// months use their last day, as in the generator.
function dueDateIn(year, month, day) {
    var lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
}

function monthKey(date) {
    return date.getUTCFullYear() * 12 + date.getUTCMonth();
}

// Each month from range.from to range.to (both included), or null if the range is invalid.
function monthsIn(range) {
    if (range == null || validationErrors(range, monthRangeSchema).length > 0) {
        return null;
    }

    var from = new Date(range.from), to = new Date(range.to);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
        return null;
    }

    var first = monthKey(from), last = monthKey(to);
    if (last < first || last - first + 1 > maxMonths) {
        return null;
    }

    var months = [];
    for (var key = first; key <= last; key++) {
        months.push({ year: Math.floor(key / 12), month: key % 12 });
    }
    return months;
}

// "Energy [3/12]" and "energy" are the same bill.
function descriptionKey(description) {
    return (description || '').replace(/\s*\[\d+\/\d+\]\s*$/, '').trim().toLowerCase();
}

function byId(list, id) {
    for (var i = 0; i < list.length; i++) {
        if (String(list[i]._id) == id) {
            return list[i];
        }
    }
    return null;
}

// Gives the entry the recurring item's amount, account, category, currency
// and lines, with its totals worked out as the expense and income services
// do. Lines already paid or received (matched by description) stay so, and
// a fully paid or received entry stays fully paid at the new amount.
function copyMoney(entry, recurring) {
    var entryType = entryTypes[recurring.type];
    var done = entry.status == entryType.doneStatus;

    if (isSplit(recurring)) {
        var doneLines = {};
        (entry.detail || []).forEach(function (line) {
            if (line.status == entryType.doneStatus) {
                doneLines[descriptionKey(line.description)] = true;
            }
        });

        var lines = recurring.detail.map(function (line) {
            var copy = pickFields(line, lineFields);
            copy.status = done || doneLines[descriptionKey(line.description)] ? entryType.doneStatus : 'Em aberto';
            return copy;
        });

        var amount = 0, doneAmount = 0;
        lines.forEach(function (line) {
            amount += line.amount;
            if (line.status == entryType.doneStatus) {
                doneAmount += line.amount;
            }
        });

        entry.detail = lines;
        entry.account_id = null;
        entry.category_id = null;
        entry.currency_id = null;
        entry.amount = amount;
        entry[entryType.doneAmountField] = doneAmount;
        entry.status = amount == doneAmount ? entryType.doneStatus : 'Em aberto';
    } else {
        var wasSplit = isSplit(entry);
        entry.detail = [];
        entry.amount = recurring.amount;
        entry.account_id = recurring.account_id;
        entry.category_id = recurring.category_id;
        entry.currency_id = recurring.currency_id;
        if (done) {
            entry[entryType.doneAmountField] = entry.amount;
        } else if (wasSplit) {
            entry[entryType.doneAmountField] = 0;
        }
    }
}

function newEntry(recurring, year, month) {
    var entryType = entryTypes[recurring.type];
    var item = new entryType.model();

    item.description = recurring.description;
    item.dueDate = dueDateIn(year, month, recurring.day);
    item.status = 'Em aberto';
    item[entryType.doneAmountField] = 0;
    item.notes = recurring.notes;
    item.user_id = recurring.user_id;
    item.recurring_id = recurring.id;
    copyMoney(item, recurring);

    if (recurring.type == 'Despesa') {
        item.scheduledPayment = recurring.scheduledPayment;
    }

    return item;
}

// The months that don't have an entry from this recurring item yet.
function missingMonths(recurring, months) {
    var model = entryTypes[recurring.type].model;
    var first = months[0], last = months[months.length - 1];

    return model.find({
        recurring_id: recurring.id,
        user_id: recurring.user_id,
        dueDate: { $gte: new Date(Date.UTC(first.year, first.month, 1)), $lt: new Date(Date.UTC(last.year, last.month + 1, 1)) }
    }, { dueDate: 1 }).then(function (existing) {
        var taken = {};
        existing.forEach(function (entry) {
            taken[monthKey(entry.dueDate)] = true;
        });

        return months.filter(function (m) { return !taken[m.year * 12 + m.month]; });
    });
}

// One open entry per month, skipping months that already have one from this recurring item.
function createMissingEntries(recurring, months) {
    var model = entryTypes[recurring.type].model;

    return missingMonths(recurring, months).then(function (missing) {
        var items = missing.map(function (m) { return newEntry(recurring, m.year, m.month); });

        return model.create(items).then(function () {
            return { created: items.length, skipped: months.length - items.length };
        });
    });
}

// Creates the missing entries in the range for every recurring expense or
// income of the user, or with `dryRun` only counts them. Sends how many
// recurring items there are and how many entries were (or would be) created
// and skipped.
function rangeForAll(userId, type, range, dryRun, callbackSuccess, callbackError) {
    if (entryTypes[type] == undefined) {
        return callbackError('invalid type', 400);
    }

    var months = monthsIn(range);
    if (months == null) {
        return callbackError('invalid range', 400);
    }

    Recurring.find({ user_id: userId, type: type }).then(function (list) {
        return Promise.all(list.map(function (recurring) {
            if (!dryRun) {
                return createMissingEntries(recurring, months);
            }
            return missingMonths(recurring, months).then(function (missing) {
                return { created: missing.length, skipped: months.length - missing.length };
            });
        })).then(function (results) {
            callbackSuccess(results.reduce(function (total, result) {
                total.created += result.created;
                total.skipped += result.skipped;
                return total;
            }, { items: list.length, created: 0, skipped: 0 }));
        });
    })
        .then(null, function (error) {
            callbackError(error, 400);
        });
}

// A new day keeps the entry in its own month. Paid or received entries stay
// fully paid at the new amount. When the lines change, or the entry is split
// and the recurring item isn't (or the other way round), the entry takes all
// of the money fields, so it is never left half split.
function applyChanges(entry, recurring, fields) {
    var entryType = entryTypes[recurring.type];
    var moneyChanged = fields.some(function (field) { return moneyFields.indexOf(field) != -1; });
    var reshape = moneyChanged && (fields.indexOf('detail') != -1 || isSplit(entry) != isSplit(recurring));

    fields.forEach(function (field) {
        if (field == 'day') {
            entry.dueDate = dueDateIn(entry.dueDate.getUTCFullYear(), entry.dueDate.getUTCMonth(), recurring.day);
        } else if (field == 'scheduledPayment' && recurring.type != 'Despesa') {
            return;
        } else if (moneyFields.indexOf(field) == -1 || !reshape) {
            entry[field] = recurring[field];
        }
    });

    if (reshape) {
        copyMoney(entry, recurring);
    } else if (fields.indexOf('amount') != -1 && entry.status == entryType.doneStatus) {
        entry[entryType.doneAmountField] = entry.amount;
    }
}

module.exports = {

    getById: function (id, callbackSuccess, callbackError) {
        Recurring.findById(id).then(function (recurring) {
            if (recurring == null) {
                return callbackError('not found', 404);
            }
            callbackSuccess(recurring);
        })
            .then(null, function (error) {
                callbackError(error, 400);
            });
    },

    // The user's recurring expenses or incomes, with their account, category,
    // currency and the due date of the last entry they created.
    get: function (userId, type, callbackSuccess, callbackError) {
        if (entryTypes[type] == undefined) {
            return callbackError('invalid type', 400);
        }

        Recurring.find({ user_id: userId, type: type }).sort({ day: 1, description: 1 }).lean().then(function (list) {
            var ids = list.map(function (recurring) { return String(recurring._id); });

            return Promise.all([
                entryTypes[type].model.aggregate([
                    { $match: { user_id: userId, recurring_id: { $in: ids } } },
                    { $group: { _id: '$recurring_id', lastDueDate: { $max: '$dueDate' } } }
                ]),
                Categories.find().lean(),
                Accounts.find().lean(),
                Currencies.find().lean()
            ]).then(function (results) {
                var lastDueDates = {};
                results[0].forEach(function (group) {
                    lastDueDates[group._id] = group.lastDueDate;
                });

                list.forEach(function (recurring) {
                    recurring.lastDueDate = lastDueDates[String(recurring._id)] || null;
                    recurring._category = byId(results[1], recurring.category_id);
                    recurring._account = byId(results[2], recurring.account_id);
                    recurring._currency = byId(results[3], recurring.currency_id);

                    var categoryNames = [];
                    (recurring.detail || []).forEach(function (line) {
                        line._category = byId(results[1], line.category_id);
                        line._account = byId(results[2], line.account_id);
                        line._currency = byId(results[3], line.currency_id);
                        if (line._category && categoryNames.indexOf(line._category.name) == -1) {
                            categoryNames.push(line._category.name);
                        }
                    });
                    recurring._categoryNames = isSplit(recurring)
                        ? categoryNames.join(' - ')
                        : (recurring._category ? recurring._category.name : '');
                });

                callbackSuccess(list);
            });
        })
            .then(null, function (error) {
                callbackError(error);
            });
    },

    // Creates the recurring item, links the chosen existing entries to it and
    // creates entries for body.range, if sent.
    create: function (userId, body, callbackSuccess, callbackError) {
        var recurring = withTotals(pickTemplate(body));
        recurring.type = body.type;
        recurring.user_id = userId;
        if (recurring.type == 'Receita') {
            delete recurring.scheduledPayment;
        }

        var errors = validationErrors(recurring, recurringSchema);
        if (body.link !== undefined) {
            errors = errors.concat(validationErrors(body.link, entryIdsSchema));
        }
        if (errors.length > 0) {
            return callbackError(errors, 400);
        }

        var months = null;
        if (body.range !== undefined) {
            months = monthsIn(body.range);
            if (months == null) {
                return callbackError('invalid range', 400);
            }
        }

        var model = entryTypes[recurring.type].model;
        var link = body.link || [];

        Recurring.create(recurring).then(function (created) {
            var linking = link.length == 0 ? Promise.resolve({ modifiedCount: 0 }) : model.updateMany(
                { _id: { $in: link }, user_id: userId, recurring_id: null },
                { $set: { recurring_id: created.id } }
            );

            return linking.then(function (linked) {
                var creating = months == null ? Promise.resolve({ created: 0, skipped: 0 }) : createMissingEntries(created, months);

                return creating.then(function (result) {
                    callbackSuccess({ _id: created.id, linked: linked.modifiedCount, created: result.created, skipped: result.skipped });
                });
            });
        })
            .then(null, function (error) {
                callbackError(error, 400);
            });
    },

    // Saves the recurring item and copies the fields that changed to the
    // entries listed in body.applyTo.
    edit: function (userId, id, body, callbackSuccess, callbackError) {
        if (body.applyTo !== undefined) {
            var applyErrors = validationErrors(body.applyTo, entryIdsSchema);
            if (applyErrors.length > 0) {
                return callbackError(applyErrors, 400);
            }
        }

        Recurring.findById(id).then(function (current) {
            if (current == null) {
                return callbackError('not found', 404);
            }

            var before = current.toObject();
            var recurring = withTotals(Object.assign(pickTemplate(before), pickTemplate(body)));
            recurring.type = current.type;
            recurring.user_id = userId;
            if (recurring.type == 'Receita') {
                delete recurring.scheduledPayment;
            }

            var errors = validationErrors(recurring, recurringSchema);
            if (errors.length > 0) {
                return callbackError(errors, 400);
            }

            var fields = changedFields(before, recurring);
            // Splitting it clears the account, category and currency it had.
            current.set(Object.assign({ account_id: undefined, category_id: undefined, currency_id: undefined }, recurring));

            return current.save().then(function (saved) {
                var applyTo = body.applyTo || [];
                if (applyTo.length == 0 || fields.length == 0) {
                    return callbackSuccess({ updated: 0 });
                }

                var model = entryTypes[saved.type].model;
                return model.find({ _id: { $in: applyTo }, recurring_id: id, user_id: userId }).then(function (entries) {
                    entries.forEach(function (entry) {
                        applyChanges(entry, saved, fields);
                    });

                    return Promise.all(entries.map(function (entry) { return entry.save(); })).then(function () {
                        callbackSuccess({ updated: entries.length });
                    });
                });
            });
        })
            .then(null, function (error) {
                callbackError(error, 400);
            });
    },

    // Deletes the recurring item. Its open entries due on or after
    // deleteOpenFrom are deleted too, if sent, unless one of their lines is
    // already paid or received; the others stay, unlinked.
    delete: function (userId, id, deleteOpenFrom, callbackSuccess, callbackError) {
        var from = null;
        if (deleteOpenFrom) {
            from = new Date(deleteOpenFrom);
            if (isNaN(from.getTime())) {
                return callbackError('invalid date', 400);
            }
        }

        Recurring.findById(id).then(function (recurring) {
            if (recurring == null) {
                return callbackError('not found', 404);
            }

            var entryType = entryTypes[recurring.type];
            var model = entryType.model;
            var removing = from == null ? Promise.resolve({ deletedCount: 0 }) : model.deleteMany({
                recurring_id: id, user_id: userId, status: 'Em aberto', 'detail.status': { $ne: entryType.doneStatus }, dueDate: { $gte: from }
            });

            return removing.then(function (removed) {
                return model.updateMany({ recurring_id: id, user_id: userId }, { $unset: { recurring_id: 1 } })
                    .then(function () {
                        return Recurring.deleteOne({ _id: id });
                    })
                    .then(function () {
                        callbackSuccess({ deleted: removed.deletedCount });
                    });
            });
        })
            .then(null, function (error) {
                callbackError(error, 500);
            });
    },

    // Every entry linked to the recurring item, oldest first.
    getEntries: function (userId, id, callbackSuccess, callbackError) {
        Recurring.findById(id).then(function (recurring) {
            if (recurring == null) {
                return callbackError('not found', 404);
            }

            return entryTypes[recurring.type].model.find({ recurring_id: id, user_id: userId })
                .sort({ dueDate: 1, description: 1 })
                .lean()
                .then(function (entries) {
                    callbackSuccess(entries);
                });
        })
            .then(null, function (error) {
                callbackError(error, 400);
            });
    },

    createEntries: function (userId, id, range, callbackSuccess, callbackError) {
        var months = monthsIn(range);
        if (months == null) {
            return callbackError('invalid range', 400);
        }

        Recurring.findById(id).then(function (recurring) {
            if (recurring == null) {
                return callbackError('not found', 404);
            }

            return createMissingEntries(recurring, months).then(function (result) {
                callbackSuccess(result);
            });
        })
            .then(null, function (error) {
                callbackError(error, 400);
            });
    },

    // Entries for every recurring expense or income of the user, e.g. a whole new year.
    createAllEntries: function (userId, type, range, callbackSuccess, callbackError) {
        rangeForAll(userId, type, range, false, callbackSuccess, callbackError);
    },

    // What createAllEntries would send for the same range, without creating anything.
    previewAllEntries: function (userId, type, range, callbackSuccess, callbackError) {
        rangeForAll(userId, type, range, true, callbackSuccess, callbackError);
    },

    // Unlinked entries from the source entry's month on with the same
    // description, the source included, that a new recurring item can adopt.
    getLinkCandidates: function (userId, type, entryId, callbackSuccess, callbackError) {
        if (entryTypes[type] == undefined) {
            return callbackError('invalid type', 400);
        }

        var model = entryTypes[type].model;

        model.findById(entryId).then(function (source) {
            if (source == null || source.user_id != userId) {
                return callbackError('not found', 404);
            }

            var due = source.dueDate;
            var key = descriptionKey(source.description);

            return model.find({
                user_id: userId,
                recurring_id: null,
                dueDate: { $gte: new Date(Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), 1)) }
            })
                .sort({ dueDate: 1 })
                .lean()
                .then(function (entries) {
                    callbackSuccess(entries.filter(function (entry) {
                        return descriptionKey(entry.description) == key;
                    }));
                });
        })
            .then(null, function (error) {
                callbackError(error, 400);
            });
    }

}
