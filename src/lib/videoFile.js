import { useEffect, useState } from 'react';

export const fileSize = (bytes) => (bytes > 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);

// "VID_20200216_174357" says nothing in a list of matches; a date does.
export function titleFor(file) {
  const name = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
  const letters = name.replace(/[^a-z]/gi, '');
  const machine = /^(vid|img|mov|pxl|dsc|dji|gopr|gh0|whatsapp video|screen ?rec|rpreplay|trim)/i.test(name) || letters.length < 4 || /[0-9a-f]{8}-[0-9a-f]{4}/i.test(name);
  if (!machine) return name.slice(0, 80);
  const written = name.match(/(20\d\d)[- .]?(0[1-9]|1[0-2])[- .]?([0-2]\d|3[01])/);        // phones put the day in the name
  const day = written ? new Date(+written[1], +written[2] - 1, +written[3]) : new Date(file.lastModified || Date.now());
  return `Match on ${day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`;
}

// An address under which the browser can show a file that is still on this computer.
export function useFileUrl(file) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!file) return undefined;
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  return url;
}
