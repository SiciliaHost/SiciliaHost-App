// Metro di Expo, più una sola regola: i worktree delle sessioni stanno in .claude/worktrees/ con i
// loro node_modules, e senza questa esclusione Metro li scandirebbe (moduli doppi, build lente).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const existing = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
  /[\\/]\.claude[\\/].*/,
];

module.exports = config;
