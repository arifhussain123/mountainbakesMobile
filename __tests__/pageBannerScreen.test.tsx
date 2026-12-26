/**
 * @format
 */
import ReactTestRenderer from 'react-test-renderer';
import { Image, Text } from 'react-native';

let mockFocus: (() => void | (() => void)) | undefined;
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void | (() => void)) => {
    const React = require('react');
    mockFocus = cb;
    React.useEffect(() => cb(), [cb]);
  },
}));

import { ThemeProvider } from '@/shared/theme';
import { PageBanner } from '@/shared/ui/PageBanner';

const textOf = (r: ReactTestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => [t.props.children].flat().join(''));

describe('PageBanner', () => {
  let screen: ReactTestRenderer.ReactTestRenderer;
  afterEach(() => ReactTestRenderer.act(() => screen.unmount()));

  it('shows the heading, the news line and working buttons', () => {
    const onSale = jest.fn();
    const onExport = jest.fn();
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(
        <ThemeProvider><PageBanner
          title="Sales"
          note="3 recorded"
          actions={[
            { label: 'New sale', icon: 'plus', main: true, onPress: onSale },
            { label: 'Export', icon: 'file-spreadsheet', onPress: onExport, loading: true },
          ]}
        /></ThemeProvider>,
      );
    });
    expect(textOf(screen)).toEqual(expect.arrayContaining(['Sales', '3 recorded', 'New sale', 'Export']));
    const button = (label: string) => screen.root.findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];
    ReactTestRenderer.act(() => button('New sale').props.onPress());
    expect(onSale).toHaveBeenCalledTimes(1);
    expect(button('Export').props.disabled).toBe(true);
  });

  it('greets by name and changes the photo each time the screen is opened', () => {
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<ThemeProvider><PageBanner greet="Bilal" /></ThemeProvider>);
    });
    expect(textOf(screen).some((t) => /^Good (morning|afternoon|evening), Bilal$/.test(t))).toBe(true);
    const photo = () => screen.root.findByType(Image).props.source;
    for (let i = 0; i < 5; i += 1) {
      const before = photo();
      let stop: void | (() => void);
      ReactTestRenderer.act(() => {
        stop = mockFocus?.();
      });
      stop!?.();
      expect(photo()).not.toEqual(before);
    }
  });
});
