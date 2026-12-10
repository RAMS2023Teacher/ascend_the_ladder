// Talks to Apps Script. One request at a time; "BUSY:" answers changed nothing, so they are retried.
let chain = Promise.resolve();

function once(method, args) {
  return new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler((json) => {
        let res;
        try { res = JSON.parse(json); } catch (_) { return reject(new Error('The server sent something unreadable. Reload the page.')); }
        res.ok ? resolve(res.data) : reject(new Error(res.error));
      })
      .withFailureHandler((e) => reject(new Error('BUSY: ' + ((e && e.message) || 'No answer from the server.'))))
      .api(method, JSON.stringify(args || {}));
  });
}

export function call(method, args) {
  const run = async () => {
    for (let i = 0; ; i++) {
      try { return await once(method, args); } catch (e) {
        if (!String(e.message).startsWith('BUSY:') || i >= 3) throw new Error(String(e.message).replace(/^BUSY:\s*/, ''));
        await new Promise((r) => setTimeout(r, 800 * (i + 1) + Math.random() * 600));
      }
    }
  };
  const p = chain.then(run, run);
  chain = p.catch(() => {});
  return p;
}
