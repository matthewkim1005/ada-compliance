// No-op signing script — skips code signing for unsigned builds.
// electron-builder calls this instead of the default signing flow,
// which avoids the winCodeSign tool download entirely.
exports.default = async function (configuration) {
  // Skip signing
};
