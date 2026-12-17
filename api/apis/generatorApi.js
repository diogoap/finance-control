'use strict';

var utils = require('../services/utilsService');
var generatorService = require('../services/generatorService');
var expensesService = require('../services/expensesService');
var incomesService = require('../services/incomesService');

var ensureExpenseUser = function (req, res, next) {
    return utils.ensureObjectUser(req, res, next, expensesService);
}

var ensureIncomeUser = function (req, res, next) {
    return utils.ensureObjectUser(req, res, next, incomesService);
}

module.exports = function (app, url) {

    app.post('/api/generator', utils.ensureAuth, function (req, res) {
        generatorService.create(
            utils.getUserId(req),
            req.body,
            function (generatorParameters) {
                res.json('OK');
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.post('/api/generator/expenses/:id', utils.ensureAuth, ensureExpenseUser, function (req, res) {
        generatorService.repeat('Despesa', utils.getUserId(req), req.params.id, req.body,
            function () {
                res.json('OK');
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.post('/api/generator/incomes/:id', utils.ensureAuth, ensureIncomeUser, function (req, res) {
        generatorService.repeat('Receita', utils.getUserId(req), req.params.id, req.body,
            function () {
                res.json('OK');
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

}
