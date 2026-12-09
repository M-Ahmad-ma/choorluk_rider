module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['module:@react-native/babel-preset', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    // `react-native-worklets/plugin` powers Reanimated 4 and must stay last.
    plugins: ['react-native-worklets/plugin'],
  };
};
