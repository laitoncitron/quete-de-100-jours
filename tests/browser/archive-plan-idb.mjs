import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium, webkit } from '@playwright/test';

const origin = 'http://127.0.0.1:48192';
const server = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname], { stdio: 'inherit' });
try {
  for (let attempt = 0; ; attempt++) {
    try {
      if ((await fetch(origin)).ok) break;
    } catch (error) {
      if (attempt >= 30) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage();
      await page.route(origin + '/fixture', route => route.fulfill({ body: 'Fixture' }));
      await page.route(origin + '/app/voyage-import-v2.js', route => route.fulfill({
        path: new URL('../../app/voyage-import-v2.js', import.meta.url).pathname,
        contentType: 'text/javascript'
      }));
      await page.goto(origin + '/fixture');
      const result = await page.evaluate(async () => {
        const { planVoyageArchiveImport } = await import('/app/voyage-import-plan.js');
        const { openVoyageStore } = await import('/app/voyage-store.js');
        const { readVoyageArchiveEnvelope, writeVoyageArchiveEnvelope } = await import('/app/voyage-import-v2.js');
        const legacy = '{"fictional":true}';
        const legacyKey = 'quete-de-100-jours';
        localStorage.setItem(legacyKey, legacy);
        const existing = { id: 'existing', data: { title: '架空の既存航海' } };
        const incoming = { id: 'incoming', sourceId: 'source-incoming', data: { future: [null, '架空'] } };
        const source = writeVoyageArchiveEnvelope({ currentId: incoming.id, voyages: [incoming] });
        const archive = readVoyageArchiveEnvelope(source);
        const first = await openVoyageStore(indexedDB);
        await first.commit({ operationId: 'seed', expectedGeneration: 0, additions: [existing], currentId: existing.id });
        const preview = planVoyageArchiveImport(await first.read(), archive, () => 'restored');
        await first.commit({ operationId: 'add', expectedGeneration: preview.expectedGeneration, additions: preview.additions });
        first.close();
        const reopened = await openVoyageStore(indexedDB);
        const restored = await reopened.read();
        await reopened.commit({ operationId: 'switch', expectedGeneration: restored.generation, additions: [], currentId: preview.suggestedCurrentId });
        reopened.close();
        const last = await openVoyageStore(indexedDB);
        const final = await last.read();
        const repeat = planVoyageArchiveImport(final, archive, () => { throw new Error('Duplicate allocated'); });
        last.close();
        const exported = readVoyageArchiveEnvelope(writeVoyageArchiveEnvelope({
          voyages: final.voyages, currentId: final.currentId
        }));
        return { restored, exported, existing, incoming: { ...incoming, id: 'restored' }, repeat, legacyUnchanged: localStorage.getItem(legacyKey) === legacy };
      });
      assert.deepEqual(result.restored.voyages, [result.existing, result.incoming]);
      assert.equal(result.restored.currentId, 'existing');
      assert.deepEqual(result.exported, { version: 2, voyages: [result.existing, result.incoming], currentId: 'restored' });
      assert.equal(result.repeat.entries[0].kind, 'duplicate');
      assert.deepEqual(result.repeat.additions, []);
      assert.equal(result.legacyUnchanged, true);
      console.log(engine.name() + ': draft JSON → real IndexedDB → export passed');
    } finally {
      await browser.close();
    }
  }
} finally {
  server.kill();
}
