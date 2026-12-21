import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetPayload, WidgetPriority } from './widgetStorage';

interface RecentTasksWidgetProps {
  payload: WidgetPayload;
  count: 3 | 5;
}

const PRIORITY_COLORS: Record<WidgetPriority, `#${string}`> = {
  critical: '#E11D48',
  high: '#D97706',
  medium: '#2563EB',
  low: '#64748B',
};

export function RecentTasksWidget({ payload, count }: RecentTasksWidgetProps) {
  const visibleTasks = payload.tasks.slice(0, count);
  const deepLinkUri = `taskpulse://widget?count=${count}`;

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 14,
        flexDirection: 'column',
        justifyContent: 'flex-start',
        borderColor: '#E2E8F0',
        borderWidth: 1,
      }}
      clickAction="OPEN_URI"
      clickActionData={{ uri: deepLinkUri }}
    >
      {/* Header */}
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
          <TextWidget
            text={`TaskPulse · Recent ${count}`}
            style={{
              fontSize: 13,
              fontWeight: '700',
              color: '#0F172A',
            }}
          />
          <TextWidget
            text={payload.summary || 'Saved on device'}
            style={{
              fontSize: 10,
              color: '#64748B',
            }}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            backgroundColor: '#2563EB',
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
          clickAction="OPEN_URI"
          clickActionData={{ uri: deepLinkUri }}
        >
          <TextWidget
            text="+ Add"
            style={{
              fontSize: 11,
              fontWeight: '700',
              color: '#FFFFFF',
            }}
          />
        </FlexWidget>
      </FlexWidget>

      {/* Task Rows */}
      {visibleTasks.length === 0 ? (
        <FlexWidget
          style={{
            width: 'match_parent',
            paddingVertical: 14,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TextWidget
            text="No tasks synced yet. Tap to open TaskPulse."
            style={{
              fontSize: 12,
              color: '#64748B',
            }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'column' }}>
          {visibleTasks.map((task, idx) => (
            <FlexWidget
              key={task.id}
              style={{
                width: 'match_parent',
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 4,
                borderTopWidth: idx === 0 ? 1 : 0,
                borderTopColor: '#F1F5F9',
              }}
            >
              <TextWidget
                text={task.done ? '✓' : '○'}
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: task.done ? '#059669' : '#64748B',
                  marginRight: 8,
                }}
              />
              <TextWidget
                text={task.title}
                maxLines={1}
                truncate="END"
                style={{
                  fontSize: 12,
                  color: task.done ? '#94A3B8' : '#0F172A',
                }}
              />
              <FlexWidget style={{ flex: 1 }} />
              <TextWidget
                text={task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                style={{
                  fontSize: 10,
                  fontWeight: '600',
                  color: PRIORITY_COLORS[task.priority] || '#64748B',
                  marginLeft: 6,
                }}
              />
            </FlexWidget>
          ))}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
