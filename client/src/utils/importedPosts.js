// Identifiers of the original source-file posts imported on 25 December 2026.
// Their original publication dates were not recorded.
const importedPostIds = new Set([
    'd897da68-92b3-4f4a-b03b-0420e83d41f5',
    'fb821ed7-9459-442b-93e0-99f75bac2ab1',
    '618b28c4-7811-4b73-ab03-5944cd15764c',
    'ffe79565-fa48-4e8f-bfff-dded15db7d42',
    '517301e5-02e9-4fee-9469-401d782f81e3',
    '960bdd1a-a3b4-45b1-b4ed-5410711866d3',
    '1872a43b-6d09-4592-be49-15349739dc14',
]);
export const isImportedPost = id => importedPostIds.has(id);
