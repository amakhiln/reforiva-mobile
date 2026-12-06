import * as SecureStore from "expo-secure-store";

// SecureStore refuses values over about 2 KB and a Supabase session is bigger, so a value is cut into pieces.
const CHUNK = 1800;
const count = (key: string) => `${key}.n`;
const piece = (key: string, i: number) => `${key}.${i}`;

async function clear(key: string) {
  const n = Number(await SecureStore.getItemAsync(count(key)));
  for (let i = 0; i < (Number.isFinite(n) ? n : 0); i++) await SecureStore.deleteItemAsync(piece(key, i));
  await SecureStore.deleteItemAsync(count(key));
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const n = Number(await SecureStore.getItemAsync(count(key)));
    if (!Number.isInteger(n) || n < 1) return null;
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
      const part = await SecureStore.getItemAsync(piece(key, i));
      if (part === null) return null; // torn write: treat as signed out rather than hand back half a token
      parts.push(part);
    }
    return parts.join("");
  },
  async setItem(key: string, value: string): Promise<void> {
    await clear(key);
    const n = Math.max(1, Math.ceil(value.length / CHUNK));
    for (let i = 0; i < n; i++) await SecureStore.setItemAsync(piece(key, i), value.slice(i * CHUNK, (i + 1) * CHUNK));
    await SecureStore.setItemAsync(count(key), String(n));
  },
  async removeItem(key: string): Promise<void> {
    await clear(key);
  },
};
