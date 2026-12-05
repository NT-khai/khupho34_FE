export const PUBLIC_CONTENT_TTL = 30 * 60;

export type PublicContentSnapshot<T> = {
  data: T;
  fetchedAt: number;
};
