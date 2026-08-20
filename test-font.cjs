const opentype = require('opentype.js');
opentype.load('./public/signature-font.ttf', function(err, font) {
    if (err) {
         console.error('Font could not be loaded: ' + err);
    } else {
         console.log('Font loaded.');
         let count = 0;
         font.forEachGlyph('Gowtham S', 0, 0, 48, {}, (glyph, x, y, size) => {
             count++;
         });
         console.log('Glyphs:', count);
    }
});
