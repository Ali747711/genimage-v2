/** Error envelope shared by every 4xx/5xx response. Messages are ours, never upstream text. */

export type ApiErrorCode =
  | 'invalid_request'
  | 'invalid_json'
  | 'invalid_id'
  | 'invalid_idempotency_key'
  | 'invalid_upload'
  | 'file_required'
  | 'empty'
  | 'unsupported_format'
  | 'animated'
  | 'corrupt'
  | 'too_many_pixels'
  | 'file_too_large'
  | 'payload_too_large'
  | 'combined_too_large'
  | 'unknown_asset'
  | 'wrong_asset_role'
  | 'unknown_gallery_id'
  | 'unsupported_media_type'
  | 'forbidden_origin'
  | 'not_found'
  | 'not_completed'
  | 'idempotency_conflict'
  | 'busy'
  | 'not_configured'
  | 'internal_error';

export interface ApiFieldIssue {
  readonly field: string;
  readonly message: string;
}

export interface ApiErrorBody {
  readonly error: {
    readonly code: ApiErrorCode;
    readonly message: string;
    readonly fields?: readonly ApiFieldIssue[];
  };
}
