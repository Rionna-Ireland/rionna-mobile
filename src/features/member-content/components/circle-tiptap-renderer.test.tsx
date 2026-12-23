import type { HydratedNode } from '@/features/member-content/tiptap/hydrate';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { useVideoPlayer } from 'expo-video';
import * as React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CircleTiptapRenderer } from '@/features/member-content/components/circle-tiptap-renderer';
import {
  EMBED_TIPTAP_BODY,
  FILE_DOWNLOAD_TIPTAP_BODY,
  FILE_VIDEO_TIPTAP_BODY,
  IMAGE_TIPTAP_BODY,
  RICH_TEXT_TIPTAP_BODY,
  UNSUPPORTED_TIPTAP_BODY,
} from '@/features/member-content/tiptap/__fixtures__/corpus';
import { circleNodeTypes } from '@/features/member-content/tiptap/blocks';
import { hydrateCircleDoc } from '@/features/member-content/tiptap/hydrate';
import { CIRCLE_NATIVE_NODE_SUPPORT } from '@/features/member-content/tiptap/native-support';

jest.mock('react-native-webview', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');
  return {
    WebView: (props: Record<string, unknown>) =>
      ReactModule.createElement(View, props),
  };
});

describe('circleTiptapRenderer', () => {
  it('renders rich structural content and opens a safe marked link', () => {
    const onOpenUrl = jest.fn();
    render(
      <CircleTiptapRenderer
        doc={hydrateCircleDoc(RICH_TEXT_TIPTAP_BODY)}
        onOpenUrl={onOpenUrl}
      />,
    );

    expect(screen.getByText('Racecourse update')).toBeOnTheScreen();
    expect(screen.getByText('Travel early.')).toBeOnTheScreen();
    expect(screen.getByText('3.')).toBeOnTheScreen();
    expect(screen.getByText('4.')).toBeOnTheScreen();
    expect(screen.getByText('•')).toBeOnTheScreen();
    expect(screen.getByText('STALL 12')).toBeOnTheScreen();
    expect(screen.getByTestId('circle-horizontal-rule')).toBeOnTheScreen();

    fireEvent.press(screen.getByText('race card'));
    expect(onOpenUrl).toHaveBeenCalledWith('https://rionna.example/race-card');
  });

  it('renders a resolved image with explicit disk caching and Circle layout intent', () => {
    render(
      <CircleTiptapRenderer doc={hydrateCircleDoc(IMAGE_TIPTAP_BODY)} />,
    );

    const image = screen.getByTestId('circle-image-content');
    expect(image.props.source).toEqual([{
      uri: 'https://media.example/parade-ring.jpg',
    }]);
    expect(image.props.cachePolicy).toBe('memory-disk');
    expect(image.props.accessibilityLabel).toBe('Horse walking in the parade ring');
    expect(screen.getByTestId('circle-image').props.style).toEqual(
      expect.objectContaining({ alignSelf: 'flex-end', width: '50%' }),
    );
  });

  it('isolates resolved embed HTML and hands safe top-frame navigation to native code', () => {
    const onOpenUrl = jest.fn();
    render(
      <CircleTiptapRenderer
        doc={hydrateCircleDoc(EMBED_TIPTAP_BODY)}
        onOpenUrl={onOpenUrl}
      />,
    );

    const webView = screen.getByTestId('circle-embed-webview');
    expect(webView.props.source.html).toContain(
      '<iframe src="https://media.example/live"></iframe>',
    );
    expect(webView.props.sharedCookiesEnabled).toBe(false);
    expect(webView.props.style).toEqual(expect.objectContaining({ height: 220 }));

    expect(
      webView.props.onShouldStartLoadWithRequest({
        isTopFrame: true,
        url: 'about:blank',
      }),
    ).toBe(true);
    expect(
      webView.props.onShouldStartLoadWithRequest({
        isTopFrame: false,
        url: 'https://media.example/frame-resource',
      }),
    ).toBe(true);
    expect(
      webView.props.onShouldStartLoadWithRequest({
        isTopFrame: true,
        url: 'https://media.example/full-page',
      }),
    ).toBe(false);
    expect(onOpenUrl).toHaveBeenCalledWith('https://media.example/full-page');
    expect(
      webView.props.onShouldStartLoadWithRequest({
        isTopFrame: true,
        url: 'javascript:alert(1)',
      }),
    ).toBe(false);
  });

  it('preserves unknown container children and labels unsupported leaves', () => {
    render(
      <CircleTiptapRenderer doc={hydrateCircleDoc(UNSUPPORTED_TIPTAP_BODY)} />,
    );

    expect(screen.getByText('Readable future content')).toBeOnTheScreen();
    expect(screen.getByTestId('circle-unsupported-poll')).toHaveTextContent(
      'Unsupported content: poll',
    );
    expect(screen.getByTestId('circle-unsupported-futureLeaf')).toHaveTextContent(
      'Unsupported content: futureLeaf',
    );
  });

  it('deliberately categorizes every registered Circle node', () => {
    expect(Object.keys(CIRCLE_NATIVE_NODE_SUPPORT).sort()).toEqual(
      [...circleNodeTypes()].sort(),
    );
    expect(
      Object.entries(CIRCLE_NATIVE_NODE_SUPPORT)
        .filter(([, support]) => support === 'placeholder')
        .map(([type]) => type)
        .sort(),
    ).toEqual(['entity', 'mention', 'poll']);
  });
});

describe('circleTiptapRenderer file blocks', () => {
  it('shows an uploaded video as a poster with our play button, then hands over to the system controls', () => {
    render(<CircleTiptapRenderer doc={hydrateCircleDoc(FILE_VIDEO_TIPTAP_BODY)} />);
    const player = jest.mocked(useVideoPlayer).mock.results.at(-1)!.value;
    expect(useVideoPlayer).toHaveBeenLastCalledWith('https://assets-v2.circle.so/capturedvideo.MOV');

    fireEvent.press(screen.getByRole('button', { name: 'Play video' }));
    expect(player.play).toHaveBeenCalled();
    expect(screen.queryByTestId('circle-video-play')).toBeNull();
  });

  it('says when a video cannot load and retries it', () => {
    const player = jest.mocked(useVideoPlayer).mock.results.at(-1)!.value;
    player.status = 'error';
    render(<CircleTiptapRenderer doc={hydrateCircleDoc(FILE_VIDEO_TIPTAP_BODY)} />);
    player.status = 'readyToPlay';

    expect(screen.getByText('This video couldn\'t load.')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('Try again'));
    expect(player.replaceAsync).toHaveBeenCalledWith('https://assets-v2.circle.so/capturedvideo.MOV');
  });

  it('renders a non-video file as a pressable download link', () => {
    const onOpenUrl = jest.fn();
    render(
      <CircleTiptapRenderer
        doc={hydrateCircleDoc(FILE_DOWNLOAD_TIPTAP_BODY)}
        onOpenUrl={onOpenUrl}
      />,
    );

    expect(screen.queryByTestId('circle-file-webview')).not.toBeOnTheScreen();
    fireEvent.press(screen.getByText('gallops-notes.pdf'));
    expect(onOpenUrl).toHaveBeenCalledWith(
      'https://assets-v2.circle.so/gallops-notes.pdf',
    );
  });

  it('groups photos that follow each other, with +N on the fourth, and opens the tapped one', () => {
    const doc = {
      type: 'doc',
      content: [1, 2, 3, 4, 5, 6].map(n => ({ type: 'image', attrs: { url: `https://cdn.example/${n}.jpg` } })),
    } as HydratedNode;
    render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>
        <CircleTiptapRenderer doc={doc} />
      </SafeAreaProvider>,
    );

    expect(screen.getAllByTestId('circle-image-open')).toHaveLength(4);
    expect(screen.getByText('+2')).toBeOnTheScreen();
    fireEvent.press(screen.getByLabelText('View photo 2 of 6 full screen'));
    expect(screen.getByTestId('image-lightbox-count')).toHaveTextContent('2 / 6');
  });

  it('labels a photo that fails to load', () => {
    render(<CircleTiptapRenderer doc={hydrateCircleDoc(IMAGE_TIPTAP_BODY)} />);
    fireEvent(screen.getByTestId('circle-image-content'), 'error', { nativeEvent: { error: '404' } });
    expect(screen.getByText('Photo unavailable')).toBeOnTheScreen();
  });

  it('opens tapped images in a swipeable lightbox at that image', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'image', attrs: { url: 'https://cdn.example/1.jpg' } },
        { type: 'paragraph', content: [{ type: 'text', text: 'Between the photos' }] },
        { type: 'image', attrs: { url: 'https://cdn.example/2.jpg' } },
      ],
    } as HydratedNode;
    render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>
        <CircleTiptapRenderer doc={doc} />
      </SafeAreaProvider>,
    );

    expect(screen.queryByTestId('image-lightbox-count')).toBeNull();
    fireEvent.press(screen.getAllByTestId('circle-image-open')[1]);
    expect(screen.getByTestId('image-lightbox-count')).toHaveTextContent('2 / 2');

    fireEvent.press(screen.getByTestId('image-lightbox-close'));
    expect(screen.queryByTestId('image-lightbox-count')).toBeNull();
  });
});
