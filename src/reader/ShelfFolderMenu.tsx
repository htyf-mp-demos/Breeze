import {useCalm} from '../ui/useCalm';
import { FolderOrderDialog, type OrderOptions } from './FolderOrderDialog';
import { SelectionSheet } from '../ui/SelectionSheet';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import React, { useState } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import { ShelfSpeedDial, type ShelfAction } from './ShelfSpeedDial';
import { InfoDialog } from '../ui/InfoDialog';
import { SettingIcon } from '../settings/SettingIcon';

/** 书架根操作：展开菜单后选择多选或创建文件夹。 */
export function ShelfFolderMenu({
  onMulti,
  onCreate,
  onError,
  onImport,
  onExternalImport,
  flat = false,
  leftHand = false,
  instant = false,
  english = false,
  order,
  dark = false,
}: {
  order?: OrderOptions;
  dark?: boolean;
  onMulti: () => void;
  onCreate: (name: string) => void;
  onError: (message: string) => void;
  flat?: boolean;
  leftHand?: boolean;
  instant?: boolean;
  english?: boolean;
  onExternalImport?: () => void;
  onImport?: () => void;
}) {
  const [ordering, setOrdering] = useState<OrderOptions | null>(null);
  const t = (zh: string, en: string) => (english ? en : zh),
    c = useCalm(dark);
  const [help, setHelp] = useState(false),
    [external, setExternal] = useState(false),
    [creating, setCreating] = useState(false),
    [name, setName] = useState('');
  const close = () => {
    setCreating(false);
    setName('');
  };
  const create = () => {
    const value = name.trim();
    if (!value) return;
    try {
      onCreate(value);
      close();
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    }
  };
  const actions: ShelfAction[] = [
    { icon: 'multi', label: t('多选', 'Select multiple'), run: onMulti },
  ];
  if (!flat) {
    actions.push({
      icon: 'create',
      label: t('新建文件夹', 'New folder'),
      run: () => setCreating(true),
    });
    if (order)
      actions.push({
        icon: 'order',
        label: t('文件夹排序', 'Reorder folders'),
        run: () => setOrdering(order),
      });
  }
  if (onExternalImport)
    actions.push({
      icon: 'external',
      label: t('导入外部漫画', 'Import external comic'),
      run: () => setExternal(true),
    });
  if (onImport)
    actions.push({
      icon: 'restore',
      label: t('导入漫画', 'Import comic'),
      run: onImport,
    });
  actions.push({
    icon: 'help',
    label: t('帮助', 'Help'),
    run: () => setHelp(true),
  });
  return (
    <>
      <ShelfSpeedDial
        actions={actions}
        dark={dark}
        english={english}
        instant={instant}
        left={leftHand}
      />
      {help && (
        <InfoDialog
          title={t('书架说明', 'Bookshelf hints')}
          dark={dark}
          close={t('确定', 'OK')}
          onClose={() => setHelp(false)}
        >
          <Text style={{ fontSize: 15, lineHeight: 24, color: c.secondary }}>
            {t(
              '• 收藏漫画后，它会出现在书架里。从所有收藏文件夹移除它后，收藏才会取消。\n\n• 在详情页取消收藏，会同时从所有收藏文件夹移除这本漫画。\n\n• 从所有下载文件夹移除漫画后，才会删除它的下载文件。',
              '• Adding a favorite puts it on the shelf. It stays in Favorites until you remove it from every favorites folder.\n\n• Unfavoriting a comic on its detail page removes it from all favorites folders at once.\n\n• Downloaded files remain until you remove the comic from every download folder.',
            )}
          </Text>
        </InfoDialog>
      )}
      {external && (
        <SelectionSheet
          dark={dark}
          visible
          onClose={() => setExternal(false)}
          closeLabel={t('关闭', 'Close')}
          header={
            <Text style={{ color: c.text, fontSize: 20, fontWeight: '600' }}>
              {t('导入外部漫画', 'Import external comic')}
            </Text>
          }
          footer={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('取消', 'Cancel')}
              onPress={() => setExternal(false)}
              style={{ alignSelf: 'flex-end', padding: 12 }}
            >
              <Text style={{ color: c.accent }}>{t('取消', 'Cancel')}</Text>
            </Pressable>
          }
        >
          <Pressable
            accessibilityLabel={t('选择压缩包', 'Choose archive')}
            accessibilityRole="button"
            onPress={() => {
              setExternal(false);
              onExternalImport?.();
            }}
            style={{
              flexDirection: 'row',
              paddingVertical: 16,
              alignItems: 'center',
              gap: 12,
            }}
          >
            <SettingIcon name="download" color={c.secondary} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: c.text, fontSize: 16, fontWeight: '500' }}>
                {t('选择压缩包', 'Choose archive')}
              </Text>
              <Text style={{ color: c.secondary }}>
                {t(
                  '支持 ZIP / CBZ / TAR / CBT',
                  'Supports ZIP / CBZ / TAR / CBT',
                )}
              </Text>
            </View>
          </Pressable>
        </SelectionSheet>
      )}

      <>
        {ordering && (
          <FolderOrderDialog
            dark={dark}
            close={() => setOrdering(null)}
            options={{
              ...ordering,
              apply: ids => {
                try {
                  ordering.apply(ids);
                  setOrdering(null);
                } catch (e) {
                  onError(e instanceof Error ? e.message : String(e));
                }
              },
            }}
          />
        )}
      </>
      <SelectionSheet
        dark={dark}
        visible={creating}
        onClose={close}
        closeLabel={t('关闭新建文件夹', 'Close new folder')}
        header={
          <Text
            style={{
              fontSize: 22,
              color: dark ? '#e6e0e9' : '#222',
              marginBottom: 16,
            }}
          >
            {t('创建文件夹', 'Create folder')}
          </Text>
        }
        footer={
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-end',
              gap: 12,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('取消新建', 'Cancel')}
              onPress={close}
              style={{ padding: 10 }}
            >
              <Text style={{ color: dark ? '#d0bcff' : '#6750a4' }}>
                {t('取消', 'Cancel')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('确认新建', 'Create')}
              onPress={create}
              style={{ padding: 10 }}
            >
              <Text style={{ color: dark ? '#d0bcff' : '#6750a4' }}>
                {t('确定', 'OK')}
              </Text>
            </Pressable>
          </View>
        }
      >
        <BottomSheetTextInput
          accessibilityLabel={t('文件夹名称', 'Folder name')}
          autoFocus
          value={name}
          onChangeText={setName}
          onSubmitEditing={create}
          placeholder={t('文件夹名称', 'Folder name')}
          placeholderTextColor={dark ? '#cac4d0' : '#777'}
          style={{
            borderBottomWidth: 1,
            borderBottomColor: '#79747e',
            minHeight: 48,
            color: dark ? '#e6e0e9' : '#222',
            fontSize: 16,
          }}
        />
      </SelectionSheet>
    </>
  );
}
