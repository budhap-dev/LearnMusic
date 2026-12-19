/** The name students see. Storage still uses the first name, "learnmusic", so that no progress is lost. */
export const APP_NAME = 'Pick & Keys';

export function setPageTitle(title: string) {
  document.title = `${title} | ${APP_NAME}`;
}
