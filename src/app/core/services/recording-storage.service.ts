import { Injectable } from '@angular/core';

interface StoredRecording {
  exerciseId: string;
  blob: Blob;
  updatedAt: string;
}

const DATABASE_NAME = 'english-practice-recordings';
const STORE_NAME = 'recordings';

@Injectable({ providedIn: 'root' })
export class RecordingStorageService {
  async get(exerciseId: string): Promise<Blob | null> {
    const database = await this.openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).get(exerciseId);

      request.onsuccess = () => resolve((request.result as StoredRecording | undefined)?.blob ?? null);
      request.onerror = () => reject(request.error ?? new Error('The recording could not be loaded.'));
      transaction.oncomplete = () => database.close();
      transaction.onerror = () => database.close();
    });
  }

  async save(exerciseId: string, blob: Blob): Promise<void> {
    const database = await this.openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put({ exerciseId, blob, updatedAt: new Date().toISOString() } satisfies StoredRecording);

      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onerror = () => { database.close(); reject(transaction.error ?? new Error('The recording could not be saved.')); };
      transaction.onabort = () => { database.close(); reject(transaction.error ?? new Error('The recording could not be saved.')); };
    });
  }

  async delete(exerciseId: string): Promise<void> {
    const database = await this.openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).delete(exerciseId);

      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onerror = () => { database.close(); reject(transaction.error ?? new Error('The recording could not be deleted.')); };
      transaction.onabort = () => { database.close(); reject(transaction.error ?? new Error('The recording could not be deleted.')); };
    });
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('Local recording storage is unavailable in this browser.'));
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: 'exerciseId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Local recording storage could not be opened.'));
    });
  }
}
