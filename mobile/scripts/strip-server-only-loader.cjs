// App static export only: shared web modules marked `server-only` also run in the
// app's client bundle (pages filter data on the device). Drop that one import line.
module.exports = function stripServerOnly(source) {
  return source.replace(/^import\s+["']server-only["'];?[ \t]*$/m, '// server-only removed for the app static export');
};
