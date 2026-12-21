import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { PUBLISHED_APP_URL } from './src/config';
import { saveAndRefreshWidgets } from './src/widgetStorage';

function buildTargetUrl(baseUrl: string, incomingUrl: string | null): string {
  if (!incomingUrl) return baseUrl;
  const parsed = Linking.parse(incomingUrl);
  const isWidgetLink =
    parsed.hostname === 'widget' || parsed.path === 'widget' || parsed.queryParams?.view === 'widget';
  if (!isWidgetLink) return baseUrl;
  const rawCount = String(parsed.queryParams?.count || '5');
  const count = rawCount === '3' ? '3' : '5';
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}view=widget&count=${count}`;
}

const INJECTED_BRIDGE_SCRIPT = `
  (function () {
    window.TaskPulseWidgetBridge = {
      syncTasks: function (payloadJson) {
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'SYNC_WIDGET_TASKS',
            payloadJson: String(payloadJson || '{}')
          }));
        }
      }
    };
  })();
  true;
`;

export default function App() {
  const webViewRef = useRef<WebView | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [incomingUrl, setIncomingUrl] = useState<string | null>(null);

  useEffect(() => {
    Linking.getInitialURL().then((url) => {
      if (url) setIncomingUrl(url);
    });
    const sub = Linking.addEventListener('url', ({ url }) => {
      setIncomingUrl(url);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canGoBack]);

  const targetUrl = useMemo(
    () => buildTargetUrl(PUBLISHED_APP_URL, incomingUrl),
    [incomingUrl]
  );

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        payloadJson?: string;
      };
      if (data.type === 'SYNC_WIDGET_TASKS' && typeof data.payloadJson === 'string') {
        void saveAndRefreshWidgets(data.payloadJson);
      }
    } catch {
      // Ignore unrelated WebView messages
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      {hasError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Could not load TaskPulse</Text>
          <Text style={styles.errorBody}>
            Check your connection or confirm EXPO_PUBLIC_APP_URL in src/config.ts matches your
            published Google AI Studio app link.
          </Text>
          <Pressable
            style={styles.retryButton}
            onPress={() => {
              setHasError(false);
              webViewRef.current?.reload();
            }}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          source={{ uri: targetUrl }}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          cacheEnabled
          injectedJavaScriptBeforeContentLoaded={INJECTED_BRIDGE_SCRIPT}
          onMessage={handleMessage}
          onNavigationStateChange={(navState) => setCanGoBack(navState.canGoBack)}
          onError={() => setHasError(true)}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color="#2563EB" />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FB',
  },
  webview: {
    flex: 1,
    backgroundColor: '#F8F9FB',
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F9FB',
  },
  errorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  errorBody: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});
