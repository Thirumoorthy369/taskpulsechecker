import { Platform } from 'react-native';
import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);

if (Platform.OS === 'android') {
  try {
    const { registerWidgetTaskHandler } = require('react-native-android-widget');
    const { widgetTaskHandler } = require('./src/widgetTaskHandler');
    registerWidgetTaskHandler(widgetTaskHandler);
  } catch (err) {
    console.warn('TaskPulse widget handler could not be registered:', err);
  }
}
