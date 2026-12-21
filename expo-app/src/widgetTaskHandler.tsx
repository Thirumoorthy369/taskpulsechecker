import React from 'react';
import { Linking } from 'react-native';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { RecentTasksWidget } from './RecentTasksWidget';
import { loadWidgetPayload } from './widgetStorage';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const widgetName = props.widgetInfo.widgetName;
  const count: 3 | 5 = widgetName === 'Recent3Tasks' ? 3 : 5;

  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      const payload = await loadWidgetPayload();
      props.renderWidget(<RecentTasksWidget payload={payload} count={count} />);
      break;
    }

    case 'WIDGET_CLICK': {
      const uri =
        typeof props.clickActionData?.uri === 'string'
          ? props.clickActionData.uri
          : `taskpulse://widget?count=${count}`;
      try {
        await Linking.openURL(uri);
      } catch {
        // Ignore if URI cannot be handled
      }
      const payload = await loadWidgetPayload();
      props.renderWidget(<RecentTasksWidget payload={payload} count={count} />);
      break;
    }

    case 'WIDGET_DELETED':
    default:
      break;
  }
}
