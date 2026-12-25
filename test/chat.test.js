const { test } = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/index.js');
function response() {
  return { statusCode: 200, headers: {}, body: null,
    setHeader(k,v) { this.headers[k]=v; },
    status(n) { this.statusCode=n; return this; },
    json(b) { this.body=b; return this; },
    end() { return this; }
  };
}
test('health and preflight', async () => {
  const r=response(); await handler({method:'GET'},r); assert.equal(r.body.ok,true);
  const p=response(); await handler({method:'OPTIONS'},p); assert.equal(p.statusCode,204);
});
test('reject empty message', async () => {
  const r=response(); await handler({method:'POST',body:{}},r); assert.equal(r.statusCode,400);
});
test('Groq reply is returned to chat', async () => {
  const old=global.fetch, key=process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY='test-only';
  global.fetch=async (url,opts) => {
    assert.match(url,/api\.groq\.com/);
    assert.equal(JSON.parse(opts.body).messages.at(-1).content,'مرحبا');
    return {ok:true,json:async()=>({choices:[{message:{content:'أهلا'}}]})};
  };
  try {
    const r=response(); await handler({method:'POST',body:{message:'مرحبا'}},r);
    assert.equal(r.statusCode,200); assert.equal(r.body.reply,'أهلا'); assert.equal(r.body.provider,'Groq');
  } finally { global.fetch=old; if(key===undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY=key; }
});
