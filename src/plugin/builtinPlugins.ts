
export const BIKA_PLUGIN_ID = '0a0e5858-a467-4702-994a-79e608a4589d';
export const JM_PLUGIN_ID = 'bf99008d-010b-4f17-ac7c-61a9b57dc3d9';

/** 不再随应用打包图源；图源由用户从云端或其他渠道安装。 */
export function getBuiltinBundle(_pluginId: string): string { return ''; }
