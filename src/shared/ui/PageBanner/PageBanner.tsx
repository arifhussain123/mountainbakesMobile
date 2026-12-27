import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { bannerPhotos } from '@/assets';
import { DARK_SURFACES, useAppTheme } from '@/shared/theme';
import { AccentFill } from '../AccentFill';
import { Icon, type IconName } from '../Icon';
import { bannerClock, bannerGreeting, pickPhoto } from './clock';

export interface PageBannerAction {
  label: string;
  icon: IconName;
  onPress: () => void;
  /** The accent-coloured button; the others are white with black text. */
  main?: boolean;
  loading?: boolean;
}

export interface PageBannerProps {
  /** Leave out for a greeting: "Good evening, <greet>". */
  title?: string;
  greet?: string;
  note?: string;
  actions?: PageBannerAction[];
}

let lastPhoto = -1;
function nextPhoto(): number {
  lastPhoto = pickPhoto(lastPhoto, bannerPhotos.length);
  return lastPhoto;
}

const PHOTO_HEIGHT = 150;

/**
 * The top of a main screen, for every login (Figma "Page banner", phone size): a bakery photo
 * fading into a pale card with the date, the heading, one line of news and the
 * screen's main buttons. The photo changes each time the screen is opened.
 */
export function PageBanner({ title, greet, note, actions = [] }: PageBannerProps) {
  const theme = useAppTheme();
  const [photo, setPhoto] = useState(nextPhoto);
  const [now, setNow] = useState(() => new Date());

  // Tabs stay mounted, so "opened" means focused, not mounted. The first focus
  // keeps the photo picked above.
  const opened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (opened.current) setPhoto(nextPhoto());
      opened.current = true;
      setNow(new Date());
      const id = setInterval(() => setNow(new Date()), 30_000);
      return () => clearInterval(id);
    }, []),
  );

  const card = theme.isDark ? DARK_SURFACES.primarySoft : '#E4F1EF';
  const heading = title ?? (greet ? `${bannerGreeting(now)}, ${greet}` : bannerGreeting(now));

  return (
    <View style={[styles.card, { backgroundColor: card, borderColor: theme.colors.border }]}>
      <View style={styles.photoBox} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={bannerPhotos[photo]} style={styles.photo} resizeMode="cover" fadeDuration={250} />
        <LinearGradient colors={[`${card}00`, `${card}26`, card]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={styles.body}>
        <View style={styles.pill}>
          <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} />
          <Text style={styles.pillText} numberOfLines={1}>{bannerClock(now)}</Text>
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.text }]} numberOfLines={2}>
          {heading}
        </Text>
        {note ? <Text style={[styles.note, { color: theme.colors.textSecondary }]}>{note}</Text> : null}
        {actions.length > 0 ? (
          <View style={styles.actions}>
            {actions.map((a) => {
              const ink = a.main ? theme.colors.primaryText : '#000000';
              return (
                <Pressable
                  key={a.label}
                  accessibilityRole="button"
                  accessibilityLabel={a.label}
                  accessibilityState={{ busy: !!a.loading, disabled: !!a.loading }}
                  disabled={a.loading}
                  onPress={a.onPress}
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: a.main ? theme.colors.primary : '#FFFFFF', opacity: pressed ? 0.85 : 1 },
                  ]}>
                  {a.main ? <AccentFill borderRadius={14} /> : null}
                  {a.loading ? <ActivityIndicator size="small" color={ink} /> : <Icon name={a.icon} size={18} color={ink} />}
                  <Text style={[styles.buttonText, { color: ink }]} numberOfLines={1}>{a.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  photoBox: { position: 'absolute', top: 0, left: 0, right: 0, height: PHOTO_HEIGHT },
  photo: { width: '100%', height: PHOTO_HEIGHT },
  body: { paddingTop: PHOTO_HEIGHT - 20, paddingHorizontal: 16, paddingBottom: 16 },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 12, height: 28 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  pillText: { color: '#000000', fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  title: { marginTop: 10, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 },
  note: { marginTop: 4, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  button: { flex: 1, minWidth: 0, height: 44, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  buttonText: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
});
