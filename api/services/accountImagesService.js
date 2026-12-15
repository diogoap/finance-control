'use strict';

var crypto = require('crypto');
var AccountImages = require('../models/accountImagesModel');
var Accounts = require('../models/accountsModel');

// The app shrinks images to 128x128 before uploading, which lands well under this.
var MAX_BYTES = 100 * 1024;

var PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Recognise the format from the file's first bytes rather than trusting the client.
// SVG is deliberately not accepted: it can carry scripts.
function detectContentType(data) {
    if (data.length >= 8 && data.subarray(0, 8).equals(PNG_SIGNATURE)) {
        return 'image/png';
    }
    if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
        return 'image/jpeg';
    }
    if (data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') {
        return 'image/webp';
    }
    return null;
}

module.exports = {

    get: function (accountId, callbackSuccess, callbackError) {
        AccountImages.findOne({ account_id: accountId }).exec()
            .then(function (image) {
                if (image == null) {
                    return callbackError('not found', 404);
                }
                callbackSuccess(image);
            })
            .catch(function (error) {
                callbackError(error, 500);
            });
    },

    save: function (userId, accountId, body, callbackSuccess, callbackError) {
        var data = (body != undefined && typeof body.data === 'string') ? Buffer.from(body.data, 'base64') : null;

        if (data == null || data.length == 0) {
            return callbackError('Image data is required', 400);
        }
        if (data.length > MAX_BYTES) {
            return callbackError('Image must be at most 100 KB', 400);
        }

        var contentType = detectContentType(data);
        if (contentType == null) {
            return callbackError('Image must be PNG, JPEG or WebP', 400);
        }

        var version = crypto.createHash('sha256').update(data).digest('hex').slice(0, 16);

        AccountImages.findOneAndUpdate(
            { account_id: accountId },
            {
                account_id: accountId,
                user_id: userId,
                contentType: contentType,
                data: data,
                version: version,
                updatedAt: new Date()
            },
            { upsert: true }
        ).exec()
            .then(function () {
                return Accounts.findByIdAndUpdate(accountId, { imageVersion: version }).exec();
            })
            .then(function () {
                callbackSuccess(version);
            })
            .catch(function (error) {
                callbackError(error, 500);
            });
    },

    delete: function (accountId, callbackSuccess, callbackError) {
        AccountImages.deleteOne({ account_id: accountId }).exec()
            .then(function () {
                return Accounts.findByIdAndUpdate(accountId, { $unset: { imageVersion: 1 } }).exec();
            })
            .then(function () {
                callbackSuccess();
            })
            .catch(function (error) {
                callbackError(error, 500);
            });
    }

}
