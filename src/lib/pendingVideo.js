// A video that was dropped on one page and is used on the next one.
let waiting = null;
export const holdVideo = (file) => { waiting = file; };
export const takeVideo = () => { const file = waiting; waiting = null; return file; };
