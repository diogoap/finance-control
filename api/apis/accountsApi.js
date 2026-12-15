'use strict';

var utils = require('../services/utilsService');
var accountsService = require('../services/accountsService');
var accountImagesService = require('../services/accountImagesService');

var ensureAccountUser = function (req, res, next) {
    return utils.ensureObjectUser(req, res, next, accountsService);
}

module.exports = function (app, url) {

    app.get('/api/accounts/:id', utils.ensureAuth, ensureAccountUser, function (req, res) {
        var account = accountsService.getById(req.params.id,
            function (account) {
                res.json(account);
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.get('/api/accounts', utils.ensureAuth, function (req, res) {
        var url_parts = url.parse(req.url, true);
        var query = url_parts.query;

        accountsService.get(
            utils.getUserId(req),
            query,
            function (accounts) {
                res.json(accounts);
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.post('/api/accounts', utils.ensureAuth, function (req, res) {
        accountsService.create(
            utils.getUserId(req),
            req.body,
            function (account) {
                res.json({ _id: account._id });
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.delete('/api/accounts/:id', utils.ensureAuth, ensureAccountUser, function (req, res) {
        utils.sendError(res, 'Operação não suportada - Inative o registro', 405);
    })

    app.patch('/api/accounts/:id', utils.ensureAuth, ensureAccountUser, function (req, res) {
        accountsService.edit(utils.getUserId(req), req.params.id, req.body,
            function (accounts) {
                res.json('OK');
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.get('/api/accounts/:id/image', utils.ensureAuth, ensureAccountUser, function (req, res) {
        accountImagesService.get(req.params.id,
            function (image) {
                res.set('Content-Type', image.contentType);
                res.set('X-Content-Type-Options', 'nosniff');
                // The app asks for ?v=<imageVersion>, so the current version's URL never changes.
                res.set('Cache-Control', req.query.v === image.version
                    ? 'private, max-age=31536000, immutable'
                    : 'private, no-cache');
                res.send(image.data);
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.put('/api/accounts/:id/image', utils.ensureAuth, ensureAccountUser, function (req, res) {
        accountImagesService.save(utils.getUserId(req), req.params.id, req.body,
            function (version) {
                res.json({ imageVersion: version });
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

    app.delete('/api/accounts/:id/image', utils.ensureAuth, ensureAccountUser, function (req, res) {
        accountImagesService.delete(req.params.id,
            function () {
                res.json('OK');
            },
            function (error, status) {
                utils.sendError(res, error, status);
            }
        );
    })

}
