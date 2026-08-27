const { JSDOM } = require('jsdom');
const dom = new JSDOM('', { url: 'http://localhost/#dashboard' });
const window = dom.window;
window.history.pushState({ test: true }, '');
console.log(window.location.href);
