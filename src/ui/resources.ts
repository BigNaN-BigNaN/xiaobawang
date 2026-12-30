import { gunzipSync, strToU8 } from "fflate";
export const offline = (window as Window & { offline?: Record<string, string> })
  .offline;
export async function resource(url: string) {
  if (offline) {
    if (!offline[url]) throw Error(url);
    return new Response(
      new Uint8Array(gunzipSync(strToU8(atob(offline[url]), true))),
    );
  }
  return fetch(url);
}
