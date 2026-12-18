'use strict';
// Loaded into each internal server with --require. Ends the process when the
// Linky entry process that started it is gone, so no orphan keeps running.
const parent = process.ppid;
const timer = setInterval(() => {
  if (process.ppid !== parent) process.exit(0);
}, 2000);
timer.unref();
process.on('disconnect', () => process.exit(0));
