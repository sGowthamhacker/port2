const fs = require('fs');
const opentype = require('opentype.js');
const buffer = fs.readFileSync('./public/LastoriaBoldRegular.otf').buffer;
const font = opentype.parse(buffer);
console.log('Font loaded.');
let count = 0;
const fontOptions = { kerning: true, features: { liga: true, rlig: true } };
font.forEachGlyph('Gowtham S', 0, 0, 48, fontOptions, (glyph, x, y, size) => {
    count++;
});
console.log('Glyphs:', count);
