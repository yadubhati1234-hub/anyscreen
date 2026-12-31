import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Press, type, useTheme } from '../../foundation';
import type { Picture } from './types';

type PicturesProps = { title: string; pictures: readonly Picture[]; onOpen?: (id: string) => void };

/** The latest things somebody shared, as a row that runs out of the page. */
export function Pictures({ title, pictures, onOpen }: PicturesProps) {
  const theme = useTheme();
  return (
    <View style={styles.all}>
      <Text accessibilityRole="header" style={[type.heading, styles.title, { color: theme.ink }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {pictures.map(({ id, source, title: name, detail }) => {
          const inside = (
            <>
              <Image source={source} accessible={false} style={[styles.photo, { backgroundColor: theme.well }]} />
              <Text numberOfLines={1} style={[type.smallLabel, { color: theme.ink }]}>{name}</Text>
              <Text numberOfLines={1} style={[type.caption, styles.detail, { color: theme.quiet }]}>{detail}</Text>
            </>
          );
          return onOpen ? (
            <Press key={id} accessibilityLabel={`${name}, ${detail}`} onPress={() => onOpen(id)} style={styles.card}>{inside}</Press>
          ) : (
            <View key={id} accessible accessibilityLabel={`${name}, ${detail}`} style={styles.card}>{inside}</View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const WIDE = 148;

const styles = StyleSheet.create({
  all: { paddingBottom: 30 },
  title: { paddingHorizontal: 22, marginBottom: 12 },
  row: { paddingHorizontal: 22, gap: 12 },
  card: { width: WIDE },
  photo: { width: WIDE, height: WIDE * 1.2, borderRadius: 18, borderCurve: 'continuous', resizeMode: 'cover', marginBottom: 8 },
  detail: { marginTop: 1 },
});
