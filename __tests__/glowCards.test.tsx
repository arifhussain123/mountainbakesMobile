/**
 * @format
 */
import { Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { HERO_GRADIENT, HERO_GRADIENT_DARK, ThemeProvider, TILE_GLOW_DARK, useThemeStore } from '@/shared/theme';
import { Card, GlowBloom, HeroSurface, PastelTile, Sphere3D, StatCard } from '@/shared/ui';

/** Midnight Violet's glowing cards: dark mode only, light mode untouched. */
function render(mode: 'light' | 'dark', node: React.ReactElement) {
  useThemeStore.setState({ mode });
  let tree!: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(<ThemeProvider>{node}</ThemeProvider>);
  });
  return tree;
}

const glows = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(GlowBloom).map((n) => n.props.variant as string);

/** The `colors` prop of the first gradient in the tree (LinearGradient is mocked as a host component). */
const firstGradient = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.find((n) => Array.isArray(n.props.colors)).props.colors as string[];

afterAll(() => useThemeStore.setState({ mode: 'dark' }));

describe('glowing cards', () => {
  it('a Card is a glowing panel in dark mode and plain in light mode', () => {
    expect(glows(render('dark', <Card><Text>x</Text></Card>))).toEqual(['panel']);
    expect(glows(render('light', <Card><Text>x</Text></Card>))).toEqual([]);
  });

  it('the glow layer follows a card\'s own corner radius and border', () => {
    const tree = render('dark', <Card style={{ borderRadius: 12, borderWidth: 2 }}><Text>x</Text></Card>);
    const glow = tree.root.findByType(GlowBloom);
    expect(glow.props.radius).toBe(12);
    expect(glow.props.inset).toBe(2);
  });

  it('stat tiles drop the deep pastels for the glowing violet tile in dark mode', () => {
    const dark = render('dark', <PastelTile tone={0}><Text>x</Text></PastelTile>);
    expect(firstGradient(dark)).toEqual([...TILE_GLOW_DARK]);
    expect(glows(dark)).toEqual(['tile']);
    const light = render('light', <PastelTile tone={0}><Text>x</Text></PastelTile>);
    expect(firstGradient(light)).not.toEqual([...TILE_GLOW_DARK]);
    expect(glows(light)).toEqual([]);
  });

  it('StatCard uses the same tile', () => {
    expect(glows(render('dark', <StatCard label="Sold" value="12" />))).toEqual(['tile']);
  });

  it('the hero is the bright featured violet with blooms (no spheres) in dark, unchanged in light', () => {
    const dark = render('dark', <HeroSurface><Text>x</Text></HeroSurface>);
    expect(firstGradient(dark)).toEqual([...HERO_GRADIENT_DARK]);
    expect(glows(dark)).toEqual(['hero']);
    expect(dark.root.findAllByType(Sphere3D)).toHaveLength(0);
    const light = render('light', <HeroSurface><Text>x</Text></HeroSurface>);
    expect(firstGradient(light)).toEqual([...HERO_GRADIENT]);
    expect(glows(light)).toEqual([]);
    expect(light.root.findAllByType(Sphere3D)).toHaveLength(2);
  });

  it('the glow layer ignores touches, so cards stay tappable', () => {
    const tree = render('dark', <Card><Text>x</Text></Card>);
    const layer = tree.root.findByType(GlowBloom).findAll((n) => n.props.pointerEvents === 'none');
    expect(layer.length).toBeGreaterThan(0);
  });
});
