import { z } from 'zod';

import { UPLOAD_ROLES } from '../../enums/asset.enum';

/** Text fields of the POST /api/assets multipart body (the file part is separate). */
export const UploadAssetSchema = z.strictObject({
  role: z.enum(UPLOAD_ROLES),
});

export type UploadAssetInput = z.infer<typeof UploadAssetSchema>;
