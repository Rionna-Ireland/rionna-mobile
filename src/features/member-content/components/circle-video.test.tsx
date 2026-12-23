import { render, screen } from '@testing-library/react-native';
import * as React from 'react';

import { CircleVideo } from '@/features/member-content/components/circle-video';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), requireOptionalNativeModule: () => null }));
jest.mock('react-native-webview', () => ({ WebView: require('react-native').View }));

it('falls back to the sandboxed web view when the binary has no video module', () => {
  render(<CircleVideo uri={'https://cdn.example/a.mp4?x="1"'} ratio={null} duration={null} />);
  const webView = screen.getByTestId('circle-file-webview');
  expect(webView.props.source.html).toContain('<video src="https://cdn.example/a.mp4?x=&quot;1&quot;"');
  expect(webView.props.sharedCookiesEnabled).toBe(false);
});
