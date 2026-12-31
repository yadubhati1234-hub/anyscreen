import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '../../components/bottom-sheet';
import { Button } from '../../components/button';
import { SegmentedControl } from '../../components/segmented-control';
import { RollingNumber, type, useInsets, useTheme } from '../../foundation';
import type { Item } from './layout';

const SIZES = [
  { key: 'small', label: '24 × 30', price: 48 },
  { key: 'middle', label: '40 × 50', price: 85 },
  { key: 'large', label: '60 × 75', price: 140 },
];

/** What the shop of the demo opens when a print is pressed: how big, for how much, and into the bag. */
export function Print({ item, open, onClose }: { item: Item | undefined; open: boolean; onClose: () => void }) {
  const theme = useTheme();
  const insets = useInsets();
  const [size, setSize] = useState('middle');
  const price = SIZES.find((s) => s.key === size)!.price;
  return (
    <BottomSheet open={open} onClose={onClose} label={item?.title ?? ''}>
      <View style={[styles.page, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.top}>
          <View style={styles.words}>
            <Text accessibilityRole="header" numberOfLines={1} style={[type.title, styles.title, { color: theme.ink }]}>
              {item?.title}
            </Text>
            <Text numberOfLines={1} style={[type.body, { color: theme.quiet }]}>
              {[item?.place, item?.aside?.toLowerCase()].filter(Boolean).join(', ')}
            </Text>
          </View>
          <RollingNumber text={`€${price}`} size={28} weight="700" color={theme.ink} style={styles.price} />
        </View>
        <SegmentedControl label="Size in centimetres" options={SIZES} value={size} onChange={setSize} />
        <Button
          wide
          label="Put it in the bag"
          onPress={async () => {
            await new Promise((go) => setTimeout(go, 700));
            setTimeout(onClose, 900);
          }}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 24, paddingTop: 8, gap: 22 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  words: { flex: 1, gap: 2 },
  title: { fontSize: 28 },
  price: { marginTop: 4 },
});
