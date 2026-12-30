import type { PluginRegistry, InstalledPlugin } from './pluginRegistry';
import type { StringStorage } from './configRoutes';
import { deleteDownloadShelfSelection } from '../reader/deleteDownloadShelfSelection';
import type { DownloadQueue } from '../reader/downloadQueue';
import type { FolderShelfStore } from '../reader/folderShelfStore';
import type { OfflineLibrary } from '../reader/offlineLibrary';
import type { ReadHistoryStore } from '../reader/readHistory';
import type { FavoriteStore } from '../reader/favoriteStore';
import { localComicSource } from '../reader/localComicEntry';

type Options = {
  item: InstalledPlugin;
  registry: PluginRegistry;
  storage: StringStorage;
  queue: DownloadQueue;
  store: FolderShelfStore;
  offline: Pick<OfflineLibrary, 'list'>;
  history: Pick<ReadHistoryStore, 'list' | 'remove'>;
  favorites: Pick<FavoriteStore, 'list'>;
  removeFiles: (comic: { source: string; comicId: string }) => Promise<void>;
  clearCache: (id: string) => void;
};
// The caller has already confirmed deletion. Use the same journalled file
// cleanup and sync tombstones as the individual shelf actions.
export async function removeInstalledPlugin(o: Options) {
  const { id, bundle } = o.item;
  if (!id || id === localComicSource) throw Error('不能删除本地漫画');
  const owns = (entry: { source: string }) => entry.source === id;
  await o.registry.withRemoval(id, bundle, async commit => {
    await o.queue.withSourceDeletion(id, async () => {
      // Cancellation can finish a page, so read the offline index after it settles.
      const items = o.offline.list().filter(owns);
      if (items.length)
        await deleteDownloadShelfSelection({
          store: o.store,
          items,
          queue: o.queue,
          selection: {
            allLocations: true,
            from: null,
            folderIds: [],
            comics: items,
          },
          removeFiles: o.removeFiles,
        });
      o.store.removeSourceFavorites(
        id,
        o.favorites
          .list()
          .filter(owns)
          .map(entry => entry.comicId),
      );
      for (const entry of o.history.list().filter(owns))
        o.history.remove(id, entry.comicId);
      o.storage.set('plugin-config:' + encodeURIComponent(id), '{}');
      o.clearCache(id);
      commit();
    });
  });
}
