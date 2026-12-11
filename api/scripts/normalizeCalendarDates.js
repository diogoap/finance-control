'use strict';

// One-off clean-up: rewrites every calendar-day field (expense/income dueDate,
// transfer date, loan transactionDate/dueDate) to midnight UTC, the format the
// app now writes (see api/services/calendarDate.js).
//
// Older versions of the app saved the chosen day at a time that depended on the
// browser's time zone, e.g. 03:00Z from Brazil, 00:00Z from the Netherlands,
// 12:00Z from the generator, and, before April 2019, 23:00Z of the previous day
// from the Netherlands. Rule used to recover the intended day:
//   - an exact whole hour from 13:00 to 23:00 UTC is local midnight in a zone
//     east of UTC, so the intended day is the next UTC day;
//   - anything else (00:00-12:00 whole hours, or a time with minutes/seconds
//     from when the app stored the creation time) keeps its UTC day.
//
// Usage (dry run by default; prints what would change, writes nothing):
//   MONGO_ATLAS_URI=<uri> node api/scripts/normalizeCalendarDates.js
//   MONGO_ATLAS_URI=<uri> node api/scripts/normalizeCalendarDates.js --apply

var mongoose = require('mongoose');

var FIELDS = [
    { collection: 'expenses', field: 'dueDate' },
    { collection: 'incomes', field: 'dueDate' },
    { collection: 'transfers', field: 'date' },
    { collection: 'loans', field: 'transactionDate' },
    { collection: 'loans', field: 'dueDate' }
];

function intendedDay(date) {
    var isWholeHour = date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0 && date.getUTCMilliseconds() === 0;
    var dayOffset = (isWholeHour && date.getUTCHours() >= 13) ? 1 : 0;
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + dayOffset));
}

function isoDay(date) {
    return date.toISOString().slice(0, 10);
}

async function normalizeField(db, spec, apply) {
    var collection = db.collection(spec.collection);
    var query = {};
    query[spec.field] = { $type: 'date' };
    var projection = { _id: 1 };
    projection[spec.field] = 1;

    var stats = { total: 0, alreadyMidnight: 0, timeOnly: 0, dayChanged: 0 };
    var operations = [];
    var dayChanges = [];

    var cursor = collection.find(query, { projection: projection });
    for await (var doc of cursor) {
        stats.total++;
        var current = doc[spec.field];
        var target = intendedDay(current);

        if (current.getTime() === target.getTime()) {
            stats.alreadyMidnight++;
            continue;
        }

        if (isoDay(current) === isoDay(target)) {
            stats.timeOnly++;
        } else {
            stats.dayChanged++;
            dayChanges.push(doc._id + '  ' + current.toISOString() + '  ->  ' + isoDay(target));
        }

        // Filtering on the old value too means a record edited while the
        // script runs is left alone instead of being overwritten.
        var filter = { _id: doc._id };
        filter[spec.field] = current;
        var update = { $set: {} };
        update.$set[spec.field] = target;
        operations.push({ updateOne: { filter: filter, update: update } });
    }

    console.log(spec.collection + '.' + spec.field + ': ' + stats.total + ' records, ' +
        stats.alreadyMidnight + ' already at midnight UTC, ' +
        stats.timeOnly + ' only lose their time, ' +
        stats.dayChanged + ' move to a different day');
    dayChanges.forEach(function (line) {
        console.log('    ' + line);
    });

    if (apply && operations.length > 0) {
        var result = await collection.bulkWrite(operations, { ordered: false });
        console.log('    updated ' + result.modifiedCount + ' of ' + operations.length);
    }
}

async function main() {
    var apply = process.argv.indexOf('--apply') !== -1;
    var databaseUrl = process.env.MONGO_ATLAS_URI;

    if (!databaseUrl) {
        console.error('MONGO_ATLAS_URI is not set');
        process.exit(1);
    }

    await mongoose.connect(databaseUrl);
    console.log(apply ? 'Applying changes' : 'Dry run (pass --apply to write changes)');

    try {
        for (var i = 0; i < FIELDS.length; i++) {
            await normalizeField(mongoose.connection.db, FIELDS[i], apply);
        }
    } finally {
        await mongoose.disconnect();
    }
}

main().catch(function (error) {
    console.error(error);
    process.exit(1);
});
