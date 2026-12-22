'use strict';

var utils = require('../services/utilsService');
var recurringService = require('../services/recurringService');

var ensureRecurringUser = function (req, res, next) {
    return utils.ensureObjectUser(req, res, next, recurringService);
}

module.exports = function (app, url) {

    var sendJson = function (res) {
        return function (result) {
            res.json(result);
        };
    }

    var sendError = function (res) {
        return function (error, status) {
            utils.sendError(res, error, status);
        };
    }

    app.get('/api/recurring', utils.ensureAuth, function (req, res) {
        var query = url.parse(req.url, true).query;
        recurringService.get(utils.getUserId(req), query.type, sendJson(res), sendError(res));
    })

    // Declared before /api/recurring/:id so "candidates" and "entries" aren't read as ids.
    app.get('/api/recurring/candidates', utils.ensureAuth, function (req, res) {
        var query = url.parse(req.url, true).query;
        recurringService.getLinkCandidates(utils.getUserId(req), query.type, query.entryId, sendJson(res), sendError(res));
    })

    app.get('/api/recurring/entries/preview', utils.ensureAuth, function (req, res) {
        var query = url.parse(req.url, true).query;
        recurringService.previewAllEntries(utils.getUserId(req), query.type, { from: query.from, to: query.to }, sendJson(res), sendError(res));
    })

    app.post('/api/recurring/entries', utils.ensureAuth, function (req, res) {
        var body = req.body || {};
        recurringService.createAllEntries(utils.getUserId(req), body.type, { from: body.from, to: body.to }, sendJson(res), sendError(res));
    })

    app.get('/api/recurring/:id', utils.ensureAuth, ensureRecurringUser, function (req, res) {
        recurringService.getById(req.params.id, sendJson(res), sendError(res));
    })

    app.get('/api/recurring/:id/entries', utils.ensureAuth, ensureRecurringUser, function (req, res) {
        recurringService.getEntries(utils.getUserId(req), req.params.id, sendJson(res), sendError(res));
    })

    app.post('/api/recurring', utils.ensureAuth, function (req, res) {
        recurringService.create(utils.getUserId(req), req.body, sendJson(res), sendError(res));
    })

    app.post('/api/recurring/:id/entries', utils.ensureAuth, ensureRecurringUser, function (req, res) {
        recurringService.createEntries(utils.getUserId(req), req.params.id, req.body, sendJson(res), sendError(res));
    })

    app.patch('/api/recurring/:id', utils.ensureAuth, ensureRecurringUser, function (req, res) {
        recurringService.edit(utils.getUserId(req), req.params.id, req.body, sendJson(res), sendError(res));
    })

    app.delete('/api/recurring/:id', utils.ensureAuth, ensureRecurringUser, function (req, res) {
        var query = url.parse(req.url, true).query;
        recurringService.delete(utils.getUserId(req), req.params.id, query.deleteOpenFrom, sendJson(res), sendError(res));
    })

}
