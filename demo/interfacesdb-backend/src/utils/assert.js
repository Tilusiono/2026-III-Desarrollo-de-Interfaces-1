const {
    fail
} = require('./http');

function assert(condition, status, message) {
    if (!condition) fail(status, message);
}
module.exports = {
    assert
};