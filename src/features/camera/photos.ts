import { Asset } from 'expo-asset';
import { launchImageLibraryAsync } from 'expo-image-picker';

import type { Photo } from '@/features/evening/evening';

import dark from '@assets/ui/etalase-gelap.jpg';
import shelf from '@assets/ui/etalase.jpg';

/** The drawn sample shelf. The AI counts it like any other photo. */
export const sampleShelf = shelf;

export async function samplePhoto(tooDark: boolean): Promise<Photo> {
  const asset = Asset.fromModule(tooDark ? dark : shelf);
  await asset.downloadAsync();
  return { uri: asset.localUri ?? asset.uri, width: asset.width ?? 940, height: asset.height ?? 480 };
}

/** Null when nothing was chosen. */
export async function pickPhoto(): Promise<Photo | null> {
  const { assets } = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  const chosen = assets?.[0];
  return chosen ? { uri: chosen.uri, width: chosen.width, height: chosen.height } : null;
}
