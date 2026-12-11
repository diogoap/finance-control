'use strict';

// Calendar-day fields (expense/income dueDate, transfer date, loan
// transactionDate/dueDate) have no time zone, so they are stored as midnight
// UTC. The web app reads and writes them through the helpers in
// web/src/lib/dateUtils.ts.

// Returns midnight UTC of the value's UTC day. Leaves missing or invalid values
// alone so schema validation keeps reporting them.
function toUtcMidnight(value) {
    if (value == undefined) {
        return value;
    }

    var date = new Date(value);
    if (isNaN(date.getTime())) {
        return value;
    }

    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

module.exports = {
    toUtcMidnight: toUtcMidnight
};
