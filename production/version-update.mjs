import {readFile,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {assertVersionIncrease} from './version-policy.mjs';
import assert from 'node:assert/strict';

// Historical patches reconstruct 1.3.4. The release descriptor owns the final version.
export async function stampVersion(app,version) {
  assertVersionIncrease('1.3.4',version);
  for(const [name,count] of [['config.mjs',2],['core/service.mjs',1],['index.html',2],['sw.js',4]]) {
    const path=join(app,'web',name),source=await readFile(path,'utf8');
    assert.equal(source.split('1.3.4').length-1,count,'Version patch target: '+name);
    await writeFile(path,source.replaceAll('1.3.4',version));
  }
  const html=join(app,'web/index.html'); // 生成対象の公開画面だけを変更します。
  const markup=await readFile(html,'utf8'); // 認証や保存処理はそのまま保ちます。
  assert.equal(markup.split('viewport-fit=cover').length,2,'Unexpected viewport'); // 上流の変更を検出します。
  await writeFile(html,markup.replace('viewport-fit=cover','viewport-fit=contain')); // Safariにシステム領域の確保を任せます。
  const css=join(app,'web/series.css'); // シリーズ用の既存スタイルにまとめます。
  await writeFile(css,(await readFile(css,'utf8'))+await readFile('production/duo-safe.css','utf8')); // 固定ナビゲーションとダイアログも保護します。
  for(const name of await readdir(join(app,'tools'))) {
    if(!name.endsWith('.mjs'))continue;
    const path=join(app,'tools',name),source=await readFile(path,'utf8');
    const updated=source.replaceAll('1.3.4',version).replaceAll(String.raw`1\.3\.4`,version.replaceAll('.',String.raw`\.`));
    if(updated!==source)await writeFile(path,updated);
  }
}
