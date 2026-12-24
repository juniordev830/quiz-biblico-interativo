import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview:{ host:'127.0.0.1', port:0 } });
const url = 'http://127.0.0.1:'+server.httpServer.address().port;
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
try {
  const context = await browser.newContext({acceptDownloads:true, viewport:{width:390,height:844}});
  await context.route('**/*', route => route.request().url().startsWith(url+'/') ? route.continue() : route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const stats = () => page.evaluate(() => JSON.parse(localStorage.getItem('quiz-v1') || '[]'));
  async function answerOne(tab) {
    await tab.getByLabel('Livro').selectOption('João');
    await tab.getByLabel('Dificuldade').selectOption('Avançado');
    await tab.getByRole('button',{name:'Começar quiz'}).click();
    assert.equal(await tab.locator('h2:focus').count(),1);
    await tab.getByRole('button',{name:'Simão Pedro',exact:true}).click();
    await tab.getByRole('button',{name:'Ver resultado'}).click();
    assert.equal(await tab.locator('.quiz-score').innerText(),'1 de 1');
    await tab.getByLabel('Mostrar só perguntas a revisar').check();
    await tab.getByText('Nenhuma pergunta a revisar nesta rodada.').waitFor();
  }
  await answerOne(page);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('quiz-v1')).length===1);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button',{name:'Baixar resumo do desempenho'}).click()]);
  assert.deepEqual(JSON.parse(readFileSync(await download.path(),'utf8')), {rodadas:1,perguntas:1,percentualAcertos:100});
  await page.reload();
  assert.equal((await stats()).length,1);
  const other = await context.newPage();
  await other.goto(url);
  await Promise.all([answerOne(page), answerOne(other)]);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('quiz-v1')).length===3);
  assert.equal(new Set((await stats()).map(x=>x.id)).size,3);
  await other.close();
  const [backup] = await Promise.all([page.waitForEvent('download'), page.getByRole('button',{name:'Baixar backup do histórico'}).click()]);
  const backupBytes = readFileSync(await backup.path());
  assert.equal(JSON.parse(backupBytes).length,3);
  const isolated = await browser.newContext();
  const fresh = await isolated.newPage();
  await fresh.goto(url);
  await fresh.getByLabel('Restaurar e mesclar backup').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backupBytes});
  await fresh.waitForFunction(()=>JSON.parse(localStorage.getItem('quiz-v1')).length===3);
  await fresh.getByLabel('Restaurar e mesclar backup').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await fresh.getByText('Backup inválido. Nenhum registro foi alterado.').waitFor();
  assert.equal(await fresh.evaluate(()=>JSON.parse(localStorage.getItem('quiz-v1')).length),3);
  await fresh.clock.install();
  await fresh.getByLabel('Livro').selectOption('João');
  await fresh.getByLabel('Dificuldade').selectOption('Avançado');
  await fresh.getByLabel(/Cronômetro de/).check();
  await fresh.getByRole('button',{name:'Começar quiz'}).click();
  await fresh.clock.fastForward(26_000);
  await fresh.getByText(/Tempo esgotado ·/).waitFor();
  await fresh.getByRole('button',{name:'Ver resultado'}).click();
  assert.equal(await fresh.locator('.quiz-score').innerText(),'0 de 1');
  await fresh.waitForFunction(()=>JSON.parse(localStorage.getItem('quiz-v1')).length===4);
  await isolated.close();
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  const times=[];
  for(let i=0;i<5;i++){
    const start=performance.now();
    await page.reload();
    await page.getByRole('heading',{name:'Configurar rodada'}).waitFor();
    times.push(performance.now()-start);
  }
  console.log('reload com 3 registros, mediana (5) ms:', times.sort((a,b)=>a-b)[2].toFixed(2));
  await page.evaluate(()=>localStorage.setItem('quiz-v1','{dado-invalido'));
  await page.reload();
  await answerOne(page);
  await page.getByRole('alert').waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('quiz-v1')),'{dado-invalido');
  await page.evaluate(()=>localStorage.setItem('quiz-v1','[]'));
  await page.getByRole('button',{name:'Tentar salvar pendências'}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('quiz-v1')).length===1);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Browser E2E: rodada, resumo, concorrência, foco, 4 larguras, recuperação de pendência.');
} finally {
  await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
