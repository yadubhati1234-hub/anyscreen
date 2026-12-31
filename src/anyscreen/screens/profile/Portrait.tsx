import { useState } from 'react';
import { type ImageSourcePropType, StyleSheet, View } from 'react-native';

import { ActionSheet } from '../../components/action-sheet';
import { Avatar } from '../../components/avatar';
import { Button } from '../../components/button';
import { Icon, Press, useTheme } from '../../foundation';

type PortraitProps = {
  name: string;
  photo?: ImageSourcePropType;
  editing: boolean;
  onEdit: () => void;
  onPick: () => void;
  onRemove: () => void;
};

/** The photo of the person, half on the cover, with a key on its rim to change it. */
export function Portrait({ name, photo, editing, onEdit, onPick, onRemove }: PortraitProps) {
  const theme = useTheme();
  const [asking, setAsking] = useState(false);
  return (
    <View style={styles.row}>
      <Press accessibilityLabel={photo ? 'Change your photo' : 'Add a photo of yourself'} onPress={() => (photo ? setAsking(true) : onPick())} style={[styles.rim, { backgroundColor: theme.canvas }]}>
        <Avatar name={name} source={photo} size={SIZE} />
        <View style={[styles.key, { backgroundColor: theme.slab, borderColor: theme.canvas }]}>
          <Icon name="camera" size={16} weight={2.2} color={theme.onSlab} />
        </View>
      </Press>
      {editing ? null : <Button size="small" icon="pencil" label="Edit profile" onPress={onEdit} />}
      <ActionSheet
        open={asking}
        onClose={() => setAsking(false)}
        title="Your photo"
        detail={name}
        picture={photo}
        actions={[
          { label: 'Choose another one', icon: 'photo', onPress: onPick },
          { label: 'Remove it', icon: 'trash', danger: true, onPress: onRemove },
        ]}
      />
    </View>
  );
}

const SIZE = 100;
/** The page shows through all round it, which cuts it out of the cover. */
const RIM = 5;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: SIZE / 2 + RIM + 6, paddingHorizontal: 22 },
  rim: { padding: RIM, borderRadius: SIZE, marginLeft: -RIM, marginBottom: 0 },
  key: { position: 'absolute', right: 0, bottom: 2, width: 36, height: 36, borderRadius: 18, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});
