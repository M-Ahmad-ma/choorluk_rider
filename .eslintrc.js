module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // `void promise` is used deliberately to mark intentional fire-and-forget.
    'no-void': 'off',
  },
};
