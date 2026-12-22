'use strict';

var Expenses = require('../models/expensesModel');
var Incomes = require('../models/incomesModel');
var Validator = require('jsonschema').Validator;

var generatorParametersSchema = {
    "description": "Generator Parameters model validation",
    "type": "object",
    "properties": {
        "type": { "type": "string", "enum": ["Despesa", "Receita"] },
        "initialDate": { "type": "datetime" },
        "installments": { "type": "integer", "minimum": 1, "maximum": 999 },
        "dueDateType": { "type": "string", "enum": ["PrimeiroDia", "UltimoDia", "DiaEspecifico"] },
        "dueDateTypeDay": { "type": "integer" },
        "amount": { "type": "double", "minimum": 0, "exclusiveMinimum": true },
        "description": { "type": "string", "minLength": 3, "maxLength": 100 },
        "descriptionInstallmentNumber": { "type": "boolean" },
        "category_id": { "type": "string" },
        "account_id": { "type": "string" },
        "scheduledPayment": { "type": "boolean" },
        "notes": { "type": "string" },
        "user_id": { "type": "string" },
        "currency_id": { "type": "string" },
        "status": { "type": "string", "enum": ["Em aberto", "Pago", "Recebido"] },
        // Split lines; each entry gets all of them, and its amount is their total.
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
    "required": ["type", "initialDate", "installments", "dueDateType", "amount", "description", "descriptionInstallmentNumber", "user_id"],
    "oneOf": [
        { "properties": { "dueDateType": { "enum": ["PrimeiroDia", "UltimoDia"] } } },
        {
            "properties": { "dueDateTypeDay": { "minimum": 1, "maximum": 31 } },
            "required": ["dueDateTypeDay"]
        }
    ],
    "allOf": [
        // Optional; generated entries are open unless the matching done status is sent.
        {
            "anyOf": [
                { "properties": { "status": { "enum": ["Em aberto"] } } },
                { "properties": { "type": { "enum": ["Despesa"] }, "status": { "enum": ["Pago"] } } },
                { "properties": { "type": { "enum": ["Receita"] }, "status": { "enum": ["Recebido"] } } }
            ]
        },
        // Split lines replace the account, category and currency.
        {
            "anyOf": [
                { "required": ["account_id", "category_id", "currency_id"] },
                {
                    "properties": { "detail": { "minItems": 1 } },
                    "required": ["detail"]
                }
            ]
        }
    ]
};

function hasLines(params) {
    return Array.isArray(params.detail) && params.detail.length > 0;
}

var entryTypes = {
    Despesa: { model: Expenses, doneStatus: 'Pago', doneAmountField: 'amountPaid' },
    Receita: { model: Incomes, doneStatus: 'Recebido', doneAmountField: 'amountReceived' }
};

// Monthly copies of an existing expense or income. Amount, account and
// category fall back to the original's, and are ignored when it has split lines.
// The expense direct-debit flag (scheduledPayment) also falls back to the original's.
function repeatParametersSchema(type) {
    return {
        "description": "Repeat Parameters model validation",
        "type": "object",
        "properties": {
            "initialDate": { "type": "datetime" },
            "installments": { "type": "integer", "minimum": 1, "maximum": 999 },
            "dueDateTypeDay": { "type": "integer", "minimum": 1, "maximum": 31 },
            "description": { "type": "string", "minLength": 3, "maxLength": 100 },
            "descriptionInstallmentNumber": { "type": "boolean" },
            "amount": { "type": "number", "minimum": 0, "exclusiveMinimum": true },
            "account_id": { "type": "string" },
            "category_id": { "type": "string" },
            "scheduledPayment": { "type": "boolean" },
            "status": { "type": "string", "enum": ["Em aberto", entryTypes[type].doneStatus] }
        },
        "required": ["initialDate", "installments", "dueDateTypeDay", "description", "descriptionInstallmentNumber", "status"]
    };
}

function getDueDateDay(params) {
    if (params.dueDateType == 'PrimeiroDia') {
        return 1;
    } else if (params.dueDateType == 'UltimoDia') {
        var date = new Date(params.initialDate), y = date.getUTCFullYear(), m = date.getUTCMonth();
        return new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    } else {
        return params.dueDateTypeDay;
    }
}

// One due date per installment, a month apart, starting in the first month
// that still has the due day on or after initialDate.
function getDueDates(params) {
    var dueDates = [];

    // Dates are calendar days stored as midnight UTC (see calendarDate.js), so
    // all month arithmetic here is done in UTC, not the server's time zone.
    var initialDate = new Date(params.initialDate);
    var initialYear = initialDate.getUTCFullYear(), initialMonth = initialDate.getUTCMonth(), initialDay = initialDate.getUTCDate();

    if (initialDay > getDueDateDay(params)) {
        initialDate = new Date(Date.UTC(initialYear, initialMonth + 1, 1));
    } else {
        initialDate = new Date(Date.UTC(initialYear, initialMonth, 1));
    }

    for (var i = 1; i <= params.installments; i++) {
        var y = initialDate.getUTCFullYear(), m = initialDate.getUTCMonth();
        if (params.dueDateType == 'PrimeiroDia') {
            dueDates.push(new Date(Date.UTC(y, m, 1)));
        } else if (params.dueDateType == 'UltimoDia') {
            dueDates.push(new Date(Date.UTC(y, m + 1, 0)));
        } else {
            var lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

            var dueDateDay = params.dueDateTypeDay;
            if (dueDateDay > lastDay) {
                dueDateDay = lastDay;
            }

            dueDates.push(new Date(Date.UTC(y, m, dueDateDay)));
        }

        initialDate = new Date(Date.UTC(y, m + 1, 1));
    }

    return dueDates;
}

function installmentDescription(description, params, i) {
    if (params.descriptionInstallmentNumber == true) {
        return description + ' [{0}/{1}]'.replace('{0}', i).replace('{1}', params.installments);
    }
    return description;
}

function createItems(params) {
    var items = [];
    var dueDates = getDueDates(params);

    for (var i = 1; i <= params.installments; i++) {
        var item;

        if (params.type == 'Despesa') {
            item = new Expenses();
            item.scheduledPayment = params.scheduledPayment;
        } else {
            item = new Incomes();
        }

        item.description = installmentDescription(params.description, params, i);
        item.dueDate = dueDates[i - 1];
        item.status = params.status || 'Em aberto';

        if (hasLines(params)) {
            item.amount = 0;
            params.detail.forEach(function (det) {
                item.detail.push({
                    description: det.description,
                    amount: det.amount,
                    category_id: det.category_id,
                    account_id: det.account_id,
                    currency_id: det.currency_id,
                    status: item.status
                });
                item.amount += det.amount;
            });
        } else {
            item.amount = params.amount;
            item.category_id = params.category_id;
            item.account_id = params.account_id;
            item.currency_id = params.currency_id;
        }

        item[entryTypes[params.type].doneAmountField] = item.status == entryTypes[params.type].doneStatus ? item.amount : 0;
        item.notes = params.notes;
        item.user_id = params.user_id;

        items.push(item);
    }

    return items;
}

function copyItems(type, source, userId, params) {
    var entryType = entryTypes[type];
    var hasDetail = (source.detail != undefined) && (source.detail.length > 0);
    var dueDates = getDueDates({
        initialDate: params.initialDate,
        installments: params.installments,
        dueDateType: 'DiaEspecifico',
        dueDateTypeDay: params.dueDateTypeDay
    });

    return dueDates.map(function (dueDate, index) {
        var item = new entryType.model();

        item.description = installmentDescription(params.description, params, index + 1);
        item.dueDate = dueDate;
        item.status = params.status;
        item.notes = source.notes;
        item.user_id = userId;

        if (type == 'Despesa') {
            item.scheduledPayment = params.scheduledPayment != undefined ? params.scheduledPayment : source.scheduledPayment;
        }

        if (hasDetail) {
            item.amount = 0;
            source.detail.forEach(function (det) {
                item.detail.push({
                    description: det.description,
                    amount: det.amount,
                    category_id: det.category_id,
                    account_id: det.account_id,
                    currency_id: det.currency_id,
                    status: params.status
                });
                item.amount += det.amount;
            });
        } else {
            item.amount = params.amount != undefined ? params.amount : source.amount;
            item.account_id = params.account_id || source.account_id;
            item.category_id = params.category_id || source.category_id;
            item.currency_id = source.currency_id;
        }

        item[entryType.doneAmountField] = params.status == entryType.doneStatus ? item.amount : 0;

        return item;
    });
}

module.exports = {

    create: function (userId, generatorParameters, callbackSuccess, callbackError) {
        generatorParameters.user_id = userId;
        if (hasLines(generatorParameters)) {
            generatorParameters.amount = generatorParameters.detail.reduce(function (total, det) {
                return total + (det != null && typeof det.amount == 'number' ? det.amount : 0);
            }, 0);
        }
        var val = new Validator().validate(generatorParameters, generatorParametersSchema);

        if (val.errors.length == 0) {
            var items = createItems(generatorParameters);
            var promisseCreate;

            if (generatorParameters.type == 'Despesa') {
                promisseCreate = Expenses.create(items);

            } else {
                promisseCreate = Incomes.create(items);
            }

            promisseCreate.then(function () {
                callbackSuccess();
            })
                .then(null, function (error) {
                    callbackError(error, 400);
                });
        } else {
            callbackError(val.errors, 400)
        }
    },

    repeat: function (type, userId, sourceId, repeatParameters, callbackSuccess, callbackError) {
        var val = new Validator().validate(repeatParameters, repeatParametersSchema(type));

        if (val.errors.length == 0) {
            var model = entryTypes[type].model;

            model.findById(sourceId).then(function (source) {
                if (source == null) {
                    return callbackError('not found', 404);
                }

                return model.create(copyItems(type, source, userId, repeatParameters)).then(function () {
                    callbackSuccess();
                });
            })
                .then(null, function (error) {
                    callbackError(error, 400);
                });
        } else {
            callbackError(val.errors, 400)
        }
    }

}
