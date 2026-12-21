import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { RecentTasksWidget } from './RecentTasksWidget';

export type WidgetPriority = 'low' | 'medium' | 'high' | 'critical';

export interface WidgetTask {
  id: string;
  title: string;
  priority: WidgetPriority;
  category: string;
  dueDate: string;
  done: boolean;
  statusMark: '✓' | '○';
}

export interface WidgetPayload {
  summary: string;
  updatedAt: string;
  pendingCount: number;
  tasks: WidgetTask[];
}

const STORAGE_KEY = 'taskpulse_widget_payload_v1';

export const EMPTY_PAYLOAD: WidgetPayload = {
  summary: 'Open TaskPulse to sync tasks',
  updatedAt: '',
  pendingCount: 0,
  tasks: [],
};

export async function loadWidgetPayload(): Promise<WidgetPayload> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PAYLOAD;
    const parsed = JSON.parse(raw) as Partial<WidgetPayload>;
    if (!Array.isArray(parsed.tasks)) return EMPTY_PAYLOAD;
    return {
      summary: typeof parsed.summary === 'string' ? parsed.summary : 'Synced from TaskPulse',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      pendingCount: typeof parsed.pendingCount === 'number' ? parsed.pendingCount : 0,
      tasks: parsed.tasks,
    };
  } catch {
    return EMPTY_PAYLOAD;
  }
}

export async function saveAndRefreshWidgets(payloadJson: string): Promise<void> {
  let payload: WidgetPayload = EMPTY_PAYLOAD;
  try {
    const parsed = JSON.parse(payloadJson) as WidgetPayload;
    if (Array.isArray(parsed.tasks)) {
      payload = parsed;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    return;
  }

  const widgets: Array<{ name: 'Recent3Tasks' | 'Recent5Tasks'; count: 3 | 5 }> = [
    { name: 'Recent3Tasks', count: 3 },
    { name: 'Recent5Tasks', count: 5 },
  ];

  await Promise.all(
    widgets.map(({ name, count }) =>
      requestWidgetUpdate({
        widgetName: name,
        renderWidget: () => React.createElement(RecentTasksWidget, { payload, count }),
        widgetNotFound: () => {
          // Widget not placed on the home screen yet
        },
      }).catch(() => undefined)
    )
  );
}
