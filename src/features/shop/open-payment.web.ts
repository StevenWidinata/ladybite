/** Browsers only allow a new tab right after the tap, so it opens first and gets its address later. */
export async function openPayment(find: () => Promise<string | undefined>) {
  const tab = window.open('', '_blank');
  const url = await find();
  if (!url) return tab?.close();
  if (!tab) return window.location.assign(url);
  tab.opener = null;
  tab.location.replace(url);
}
