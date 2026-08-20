const fs = require('fs');
const opentype = require('opentype.js');
const buffer = fs.readFileSync('./public/LastoriaBoldRegular.otf').buffer;
const font = opentype.parse(buffer);
const fontOptions = { kerning: true, features: { liga: true, rlig: true } };
let validPaths = 0;
font.forEachGlyph('Gowtham S', 0, 0, 48, fontOptions, (glyph, glyphX, glyphY, glyphFontSize) => {
    const pathData = glyph.getPath(glyphX, glyphY, glyphFontSize).toPathData(3).trim();
    if (pathData) validPaths++;
});
console.log('Valid paths:', validPaths);
