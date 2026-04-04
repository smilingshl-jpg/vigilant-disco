const { getShortType } = require('./backend/src/services/documentService');
const assert = require('assert');

const testCases = [
    { mime: 'application/pdf', expected: 'pdf' },
    { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', expected: 'pptx' },
    { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', expected: 'docx' },
    { mime: 'image/png', expected: 'png' },
    { mime: 'image/jpeg', expected: 'jpeg' },
    { mime: 'text/plain', expected: 'txt' },
    { mime: 'text/csv', expected: 'csv' },
    { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', expected: 'xlsx' }
];

console.log('--- Verifying MIME Type Mapping ---');
testCases.forEach(({ mime, expected }) => {
    const result = getShortType(mime);
    console.log(`Input: ${mime.padEnd(80)} -> Output: ${result.padEnd(10)} [Length: ${result.length}]`);
    assert.strictEqual(result, expected, `Failed for ${mime}`);
    assert(result.length <= 20, `MIME type too long for VARCHAR(20): ${result}`);
});

console.log('\n--- SUCCESS: All MIME types map correctly to strings <= 20 characters ---');
