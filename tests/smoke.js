// putul-bd smoke test - raw CDP over file:// (headless_shell).
// Usage: node tests/smoke.js [width] [height]
// Writes tests/smoke-<WxH>.png and prints PASS/FAIL lines + console errors.
const { execFile } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const W = parseInt(process.argv[2] || '1280', 10);
const H = parseInt(process.argv[3] || '900', 10);
const CHROME = process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell';
const PAGE = 'file:///home/hatch/workspace/muse-project-factory/builds/putul-bd/index.html';
const PORT = 9477 + (W === 390 ? 1 : 0);

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
    }).on('error', rej);
  });
}
function wsConnect(url) {
  const crypto = require('crypto');
  const net = require('net');
  const u = new URL(url);
  const key = crypto.randomBytes(16).toString('base64');
  return new Promise((resolve, reject) => {
    const sock = net.connect(u.port, u.hostname, () => {
      sock.write(`GET ${u.pathname} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), hs = false, id = 0;
    const pending = new Map();
    const events = [];
    function send(method, params) {
      return new Promise((res2, rej2) => {
        const mid = ++id;
        pending.set(mid, { res: res2, rej: rej2 });
        const payload = Buffer.from(JSON.stringify({ id: mid, method, params: params || {} }));
        const mask = crypto.randomBytes(4);
        let header;
        if (payload.length < 126) header = Buffer.from([0x81, 0x80 | payload.length]);
        else if (payload.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0xFE; header.writeUInt16BE(payload.length, 2); }
        else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0xFF; header.writeBigUInt64BE(BigInt(payload.length), 2); }
        const masked = Buffer.from(payload);
        for (let i = 0; i < masked.length; i++) masked[i] ^= mask[i % 4];
        sock.write(Buffer.concat([header, mask, masked]));
      });
    }
    function parseFrames() {
      while (true) {
        if (buf.length < 2) return;
        const fin = buf[0] & 0x80, op = buf[0] & 0x0f;
        let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + len) return;
        const payload = buf.slice(off, off + len);
        buf = buf.slice(off + len);
        if (op === 1) {
          try {
            const msg = JSON.parse(payload.toString());
            if (msg.id && pending.has(msg.id)) { pending.get(msg.id).res(msg); pending.delete(msg.id); }
            else if (msg.method) events.push(msg);
          } catch (e) { /* ignore */ }
        }
      }
    }
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!hs) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        buf = buf.slice(idx + 4); hs = true;
        resolve({ send, events, close: () => sock.destroy() });
      } else parseFrames();
    });
    sock.on('error', reject);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const chrome = execFile(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--window-size=' + W + ',' + H, 'about:blank'
  ], () => {});
  let fails = 0;
  const fail = m => { fails++; console.log('FAIL - ' + m); };
  const ok = m => console.log('ok - ' + m);
  try {
    let targets = null;
    for (let i = 0; i < 30; i++) { await sleep(500); try { targets = JSON.parse(await get('/json')); break; } catch (e) {} }
    if (!targets) throw new Error('chrome did not start');
    const page = targets.find(t => t.type === 'page');
    const ws = await wsConnect(page.webSocketDebuggerUrl);
    await ws.send('Page.enable');
    await ws.send('Runtime.enable');
    await ws.send('Log.enable');
    await ws.send('Network.enable');
    await ws.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W <= 500 });
    await ws.send('Page.navigate', { url: PAGE });
    await sleep(2500);

    const evalJs = async expr => {
      const r = await ws.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text));
      return r.result && r.result.result ? r.result.result.value : undefined;
    };

    // 1. No console errors / failed requests
    const errs = ws.events.filter(e => (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') ||
      (e.method === 'Runtime.exceptionThrown'));
    if (errs.length) fail('console errors: ' + JSON.stringify(errs.slice(0, 3)));
    else ok('no console errors / exceptions');
    const failedReq = ws.events.filter(e => e.method === 'Network.loadingFailed' || (e.method === 'Log.entryAdded' && /Failed to load resource/.test(e.params.entry.text || '')));
    if (failedReq.length) fail('failed requests: ' + JSON.stringify(failedReq.slice(0, 2)));
    else ok('no failed requests');

    // 2. Rendered content counts
    const stats = await evalJs(`[...document.querySelectorAll('#stats .stat strong')].map(e=>e.textContent).join(',')`);
    if (stats !== '6,4,7,10') fail('hero stats should be 6,4,7,10, got ' + stats);
    else ok('hero stats 6/4/7/10');
    const facts = await evalJs(`document.querySelectorAll('#fact-grid .fact').length`);
    if (facts !== 6) fail('expected 6 fact cards, got ' + facts); else ok('6 fact cards rendered');
    const ftext = await evalJs(`document.getElementById('fact-grid').textContent`);
    if (!/1,000 years/.test(ftext) || !/9 strings/.test(ftext) || !/Brahmanbaria/.test(ftext) || !/29 June 2026/.test(ftext) || !/50\u201360 teams/.test(ftext)) fail('fact cards should carry 1,000 years / 9 strings / Brahmanbaria / 29 June 2026 / 50-60 teams');
    else ok('fact cards carry verified numbers');
    if (!/Banglapedia/.test(ftext)) fail('facts should cite Banglapedia'); else ok('facts cite Banglapedia');
    const tls = await evalJs(`document.querySelectorAll('#timeline .tl').length`);
    if (tls !== 8) fail('expected 8 timeline events, got ' + tls); else ok('8 timeline events rendered');
    const tltext = await evalJs(`document.getElementById('timeline').textContent`);
    if (!/1947/.test(tltext) || !/2010/.test(tltext) || !/10 troupes/.test(tltext)) fail('timeline should mention 1947 / 2010 / 10 troupes'); else ok('timeline: 1947, 2010, 10 troupes');
    const gloss = await evalJs(`document.querySelectorAll('#glossary .fact').length`);
    if (gloss !== 8) fail('expected 8 glossary terms, got ' + gloss); else ok('8 glossary terms rendered');
    const gtext = await evalJs(`document.getElementById('glossary').textContent`);
    if (!/Beni putul/.test(gtext) || !/Jatra/.test(gtext) || !/EPDC/.test(gtext)) fail('glossary should mention Beni putul / Jatra / EPDC'); else ok('glossary: Beni putul, Jatra, EPDC');
    const trows = await evalJs(`document.querySelectorAll('#type-body tr').length`);
    if (trows !== 4) fail('expected 4 type rows, got ' + trows); else ok('4 type rows rendered');
    const ttext = await evalJs(`document.getElementById('type-body').textContent`);
    if (!/0.3\u20131 m/.test(ttext) || !/9 strings/.test(ttext) || !/lamp and a screen/.test(ttext)) fail('types should mention 0.3-1 m / 9 strings / lamp and screen'); else ok('types carry verified sizes');
    const note34 = await evalJs(`document.querySelector('#tab-types .note-card').textContent`);
    if (!/three forms are common/.test(note34) || !/four types/.test(note34)) fail('3-vs-4 note should disclose both counts'); else ok('3-vs-4 source note disclosed');
    const troupes = await evalJs(`document.querySelectorAll('#tr-grid .troupe').length`);
    if (troupes !== 7) fail('expected 7 troupe cards, got ' + troupes); else ok('7 troupe cards rendered');
    const masters = await evalJs(`document.querySelectorAll('#master-grid .fact').length`);
    if (masters !== 6) fail('expected 6 master cards, got ' + masters); else ok('6 master cards rendered');
    const mtext = await evalJs(`document.getElementById('master-grid').textContent`);
    if (!/Mustafa Monwar/.test(mtext) || !/Dhan Miah/.test(mtext) || !/Balaram Rajbongshi/.test(mtext) || !/Bipin Majhi/.test(mtext)) fail('masters should name Monwar / Dhan Miah / Balaram / Bipin'); else ok('masters: Monwar, Dhan Miah, Balaram, Bipin');
    const stories = await evalJs(`document.querySelectorAll('#story-grid .fact').length`);
    if (stories !== 12) fail('expected 12 story cards, got ' + stories); else ok('12 story cards rendered');
    const epdc = await evalJs(`document.querySelectorAll('#epdc-list li').length`);
    if (epdc !== 11) fail('expected 11 EPDC shows, got ' + epdc); else ok('11 EPDC shows rendered');
    const eptext = await evalJs(`document.getElementById('epdc-list').textContent`);
    if (!/Momer Putul/.test(eptext) || !/Shantir Payra/.test(eptext)) fail('EPDC list should include Momer Putul + Shantir Payra'); else ok('EPDC: Momer Putul, Shantir Payra');
    const diyPaths = await evalJs(`document.querySelectorAll('#diy-paths .card').length`);
    if (diyPaths !== 2) fail('expected 2 DIY paths, got ' + diyPaths); else ok('2 DIY paths rendered');
    const diySteps = await evalJs(`document.querySelectorAll('#diy-paths ol li').length`);
    if (diySteps !== 12) fail('expected 12 DIY steps (6+6), got ' + diySteps); else ok('12 DIY steps rendered (6+6)');
    const checks = await evalJs(`document.querySelectorAll('#diy-list .check').length`);
    if (checks !== 12) fail('expected 12 materials checklist items, got ' + checks); else ok('12 materials checklist items rendered');
    const navs = await evalJs(`document.querySelectorAll('.tabs .tab').length`);
    if (navs !== 8) fail('expected 8 tabs, got ' + navs); else ok('8 tabs rendered');

    // 3. Troupes: search Brahmanbaria -> 2, Dhaka filter -> 2, detail panel, no-match
    await evalJs(`document.getElementById('tr-search').value='Brahmanbaria'; document.getElementById('tr-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const trB = await evalJs(`document.querySelectorAll('#tr-grid .troupe').length`);
    if (trB !== 2) fail("search Brahmanbaria should show 2 troupes, got " + trB); else ok("search Brahmanbaria -> 2 troupes");
    await evalJs(`document.getElementById('tr-search').value=''; document.getElementById('tr-search').dispatchEvent(new Event('input')); 'x'`);
    await evalJs(`document.querySelector('[data-district="Dhaka"]').click(); 'x'`);
    await sleep(200);
    const trD = await evalJs(`document.querySelectorAll('#tr-grid .troupe').length`);
    if (trD !== 2) fail('Dhaka filter should show 2 troupes, got ' + trD); else ok('Dhaka filter -> 2 troupes');
    await evalJs(`document.querySelector('[data-district="all"]').click(); 'x'`);
    await evalJs(`document.querySelector('[data-troupe="royal-bina"]').click(); 'x'`);
    await sleep(200);
    const det = await evalJs(`document.getElementById('tr-detail').textContent`);
    if (!/Shamim Miah/.test(det) || !/Horse race/.test(det) || !/30 puppets/.test(det)) fail('Royal Bina detail should show Shamim Miah / Horse race / 30 puppets, got ' + det.slice(0, 150)); else ok('troupe detail panel: Royal Bina');
    await evalJs(`document.getElementById('tr-search').value='zzz'; document.getElementById('tr-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const nm = await evalJs(`document.getElementById('tr-nomatch').hidden`);
    if (nm !== false) fail('no-match message should show for zzz'); else ok('no-match message shows for empty search');
    await evalJs(`document.getElementById('tr-search').value=''; document.getElementById('tr-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);

    // 4. Stories: mythology filter -> 5, liberation -> 1
    await evalJs(`document.querySelector('[data-theme="mythology"]').click(); 'x'`);
    await sleep(200);
    const sm = await evalJs(`document.querySelectorAll('#story-grid .fact').length`);
    if (sm !== 5) fail('mythology filter should show 5 stories, got ' + sm); else ok('mythology filter -> 5 stories');
    await evalJs(`document.querySelector('[data-theme="liberation"]').click(); 'x'`);
    await sleep(200);
    const sl = await evalJs(`document.querySelectorAll('#story-grid .fact').length`);
    if (sl !== 1) fail('liberation filter should show 1 story, got ' + sl); else ok('liberation filter -> 1 story');
    await evalJs(`document.querySelector('[data-theme="all"]').click(); 'x'`);
    await sleep(200);

    // 5. DIY checklist: tick 2 -> 2/12 plan; tick all 12 -> Ready
    await evalJs(`document.querySelector('[data-check="sock-sock"]').click(); document.querySelector('[data-check="sock-buttons"]').click(); 'x'`);
    await sleep(300);
    const dv1 = await evalJs(`document.getElementById('diy-verdict').textContent`);
    if (!/2 \/ 12/.test(dv1) || !/Gather your materials/.test(dv1)) fail('2 checks should show 2 / 12 + plan verdict, got ' + dv1.slice(0, 120)); else ok('DIY checklist 2/12 -> plan verdict');
    await evalJs(`for (const cb of document.querySelectorAll('#diy-list input:not(:checked)')) cb.click(); 'x'`);
    await sleep(300);
    const dv2 = await evalJs(`document.getElementById('diy-verdict').textContent`);
    if (!/12 \/ 12/.test(dv2) || !/time to build!/.test(dv2)) fail('12 checks should show 12 / 12 + ready verdict, got ' + dv2.slice(0, 120)); else ok('DIY checklist 12/12 -> ready verdict');
    await evalJs(`document.getElementById('diy-reset').click(); 'x'`);
    await sleep(200);

    // 6. Quiz: start, answer Q1 correctly, fact shows, advance to Q2
    await evalJs(`document.getElementById('quiz-start').click(); 'x'`);
    await sleep(300);
    const qopts = await evalJs(`document.querySelectorAll('#quiz-box .quiz-opt').length`);
    if (qopts !== 4) fail('quiz should show 4 options, got ' + qopts); else ok('quiz starts with 4 options');
    const qtext = await evalJs(`document.querySelector('#quiz-box p b').textContent`);
    const correctMap = {
      'goes back at least how far': 'At least 1,000 years',
      'Rod puppetry emerged': 'Late 14th century',
      'How many types of puppets': 'Four',
      'How tall is a string puppet': '0.3\u20131 m',
      'how many strings': '9',
      'historic home of putul nach': 'Brahmanbaria',
      'most popular puppet master': 'Dhan Miah',
      'names of Mustafa Monwar': 'Parul, Bagha and Mini',
      'Dhaka Puppet Theatre founded': '2002',
      'how many puppet teams': 'About 50\u201360'
    };
    let correctText = null;
    for (const k of Object.keys(correctMap)) { if (qtext.includes(k)) { correctText = correctMap[k]; break; } }
    if (!correctText) fail('quiz question did not match any known question: ' + qtext);
    else {
      await evalJs(`[...document.querySelectorAll('#quiz-box .quiz-opt')].find(b=>b.textContent.trim()==='${correctText}').click(); 'x'`);
      await sleep(300);
      const qfb = await evalJs(`document.querySelector('#quiz-box .quiz-fb').textContent`);
      if (!/Correct!/.test(qfb)) fail('quiz correct answer should show Correct!, got ' + qfb.slice(0, 120)); else ok('quiz correct answer shows Correct! + fact');
      await evalJs(`document.getElementById('quiz-next').click(); 'x'`);
      await sleep(300);
      const q2 = await evalJs(`document.querySelector('#quiz-box p b').textContent`);
      if (!/^2\./.test(q2)) fail('quiz should advance to question 2, got ' + q2); else ok('quiz advances to question 2');
    }

    // 7. My Putul: favourite Royal Bina, add a show + note, export contains putul-bd, wrong-app import rejected
    await evalJs(`document.querySelector('.star[data-fav="royal-bina"]').click(); 'x'`);
    await sleep(300);
    const favOn = await evalJs(`document.querySelector('.star[data-fav="royal-bina"]').classList.contains('on')`);
    if (!favOn) fail('favourite star for Royal Bina should turn on'); else ok('favourite Royal Bina star toggles on');
    await evalJs(`document.getElementById('show-date').value='2026-04-14'; document.getElementById('show-troupe').value='shonar'; document.getElementById('show-place').value='Charukola fair'; document.getElementById('show-add').click(); 'x'`);
    await sleep(300);
    const slist = await evalJs(`document.getElementById('show-list').textContent`);
    if (!/Charukola fair/.test(slist) || !/Shonar Bangla/.test(slist)) fail('added show should appear in the log, got ' + slist.slice(0, 150)); else ok('added Shonar Bangla show at Charukola fair appears in log');
    await evalJs(`document.getElementById('note-text').value='Horse race was the best act'; document.getElementById('note-add').click(); 'x'`);
    await sleep(300);
    const nlist = await evalJs(`document.getElementById('note-list').textContent`);
    if (!/Horse race was the best act/.test(nlist)) fail('added note should appear, got ' + nlist.slice(0, 150)); else ok('added note appears in notes');
    await evalJs(`document.getElementById('my-export').click(); 'x'`);
    await sleep(300);
    const exp = await evalJs(`document.getElementById('io-box').value`);
    if (!/putul-bd/.test(exp) || !/Charukola fair/.test(exp) || !/Horse race/.test(exp)) fail('export should contain putul-bd, Charukola fair and Horse race'); else ok('export JSON contains putul-bd + show + note');
    await evalJs(`window.alert = function(){}; document.getElementById('io-box').value='{"app":"papaya-bd","state":{}}'; document.getElementById('my-import').click(); 'x'`);
    await sleep(300);
    const stillThere = await evalJs(`document.getElementById('show-list').textContent`);
    if (!/Charukola fair/.test(stillThere)) fail('wrong-app import should leave the log untouched'); else ok('wrong-app import rejected, log untouched');

    // 8. Language toggle to Bangla: tagline, stats digits, troupe name
    await evalJs(`document.getElementById('langBtn').click(); 'x'`);
    await sleep(400);
    const bnT = await evalJs(`document.querySelector('.tagline').textContent`);
    if (!/\u09aa\u09c1\u09a4\u09c1\u09b2/.test(bnT)) fail('Bangla toggle did not translate tagline: ' + bnT); else ok('Bangla toggle translates UI');
    const bnStat = await evalJs(`document.querySelector('#stats .stat strong').textContent`);
    if (!/[\u09E6-\u09EF]/.test(bnStat)) fail('Bengali digits expected in stats, got ' + bnStat); else ok('Bengali digits shown in stats');
    const bnTr = await evalJs(`document.querySelector('#tr-grid .troupe h4').textContent`);
    if (!/[\u0980-\u09FF]/.test(bnTr)) fail('Bangla troupe name expected, got ' + bnTr); else ok('Bangla troupe name shown');
    await evalJs(`document.getElementById('langBtn').click(); 'x'`);
    await sleep(400);

    // 9. Persistence: favourite + show + note survive reload
    await ws.send('Page.navigate', { url: PAGE });
    await sleep(2000);
    const persisted = await evalJs(`document.querySelector('.star[data-fav="royal-bina"]').classList.contains('on')`);
    if (!persisted) fail('favourite Royal Bina should persist after reload'); else ok('favourite persists after reload');
    const plist = await evalJs(`document.getElementById('show-list').textContent`);
    if (!/Charukola fair/.test(plist)) fail('show should persist after reload'); else ok('show persists after reload');
    const pnote = await evalJs(`document.getElementById('note-list').textContent`);
    if (!/Horse race was the best act/.test(pnote)) fail('note should persist after reload'); else ok('note persists after reload');
    await evalJs(`localStorage.clear(); 'x'`);

    // 10. No network requests: only file:// resources
    const reqs = ws.events.filter(e => e.method === 'Network.requestWillBeSent');
    const nonFile = reqs.filter(e => !(e.params.request.url || '').startsWith('file://') && !(e.params.request.url || '').startsWith('data:'));
    if (nonFile.length) fail('non-file requests: ' + JSON.stringify(nonFile.slice(0, 2).map(e => e.params.request.url)));
    else ok('zero non-file network requests (' + reqs.length + ' file:// requests seen)');

    // 11. No horizontal overflow
    const overflow = await evalJs(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
    if (overflow > 1) fail('horizontal overflow: ' + overflow + 'px at width ' + W);
    else ok('no horizontal overflow at width ' + W);

    // Screenshot
    const shot = await ws.send('Page.captureScreenshot', { format: 'png' });
    const out = path.join(__dirname, 'smoke-' + W + 'x' + H + '.png');
    fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
    console.log('screenshot: ' + out);
    ws.close();
  } catch (e) {
    fail('harness error: ' + e.message);
  } finally {
    chrome.kill();
  }
  console.log(fails === 0 ? '\nSMOKE PASS' : '\nSMOKE FAIL (' + fails + ' failures)');
  process.exit(fails === 0 ? 0 : 1);
})();
