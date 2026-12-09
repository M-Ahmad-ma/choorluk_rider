/**
 * @format
 */

import { AppRegistry, LogBox } from 'react-native';
import { name as appName } from './app.json';

// Must run before any app module is evaluated. Library warnings (css-interop
// still uses ImageBackground, plus assorted third-party deprecations) otherwise
// render a LogBox badge on top of the rider UI. Warnings stay visible in the
// Metro terminal and logcat.
LogBox.ignoreAllLogs(true);

const App = require('./App').default;

AppRegistry.registerComponent(appName, () => App);
