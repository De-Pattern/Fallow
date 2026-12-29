// Work of the loading that nothing else waits for (bodies that are only met far from where one begins). While the title is up the page stands idle for seconds, waiting for the graphics driver: that is when it is done, a piece to a frame (main.js).
// The way in is not offered before all of it is.
const L = []; const later = f => { L.push(f); }, soon = () => { const f = L.shift(); if (f) f(); return !L.length; };
export { later, soon };
