import { useSyncExternalStore } from 'react';
import { gameAssetStore } from './gameTextures';

/** The textures loaded from the user's game file, if any (updates when one is loaded). */
export const useGameAssets = () => useSyncExternalStore(gameAssetStore.subscribe, gameAssetStore.get);
