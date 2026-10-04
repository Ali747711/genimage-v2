/** Asset vocabularies. Values are the wire and database format shared with the frontend. */

export const ASSET_ROLES = ['product', 'inspiration', 'output'] as const;

export type AssetRole = (typeof ASSET_ROLES)[number];

/** Roles a client may upload; `output` assets are created only by the server. */
export const UPLOAD_ROLES = ['product', 'inspiration'] as const;

export type UploadRole = (typeof UPLOAD_ROLES)[number];

export const ASSET_SOURCES = ['upload', 'gallery', 'generated'] as const;

export type AssetSource = (typeof ASSET_SOURCES)[number];
