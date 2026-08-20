const fs = require('fs');
const opentype = require('opentype.js');
const buffer = fs.readFileSync('./public/signature-font.ttf').buffer;
const font = opentype.parse(buffer);
console.log('Font loaded.');
let count = 0;
font.forEachGlyph('Gowtham S', 0, 0, 48, { kerning: false, features: { } }, (glyph, x, y, size) => {
    count++;
});
console.log('Glyphs:', count);
