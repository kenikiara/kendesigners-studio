import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { C } from './theme';

/** Tap to attach a chart screenshot (gallery) or take a photo of the screen (camera). */
export function ImageSlot({ label, uri, onPick }: { label: string; uri: string | null; onPick: (uri: string) => void }) {
  const pick = async (from: 'gallery' | 'camera') => {
    if (from === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const res = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) onPick(res.assets[0].uri);
  };
  const ask = () =>
    Alert.alert(label, 'Attach chart', [
      { text: 'Screenshot from gallery', onPress: () => pick('gallery') },
      { text: 'Camera', onPress: () => pick('camera') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  return (
    <Pressable onPress={ask} style={{ flex: 1 }}>
      <View style={{ aspectRatio: 4 / 3, borderRadius: 10, backgroundColor: C.cardAlt, borderWidth: 1, borderColor: uri ? C.accent : C.border, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text style={{ color: C.muted, fontWeight: '700' }}>📷 {label}</Text>}
      </View>
    </Pressable>
  );
}
