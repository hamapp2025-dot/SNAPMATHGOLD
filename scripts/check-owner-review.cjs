const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const file = path.join(root, 'src/subscriptions/paywallPresentation.ts');
const loaded = new Module(file, module);
loaded.filename = file;
loaded._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, file);
const { buildPaywallDisplayPlans } = loaded.exports;
const reference = require('../src/subscriptions/planDisplay.json');
const unavailable = buildPaywallDisplayPlans({}, reference);
for (const [duration, price] of Object.entries({ monthly:'$9.99', semester:'$39.99', annual:'$69.99' })) {
  assert.equal(unavailable[duration].price, price);
  assert.equal(unavailable[duration].priceSource, 'reference');
  assert.equal(unavailable[duration].trialDays, 7);
}
const live = buildPaywallDisplayPlans({
  monthly: { product: { priceString:'€11,99', introPrice:{ price:0, periodUnit:'WEEK', periodNumberOfUnits:1, cycles:1 } } },
  annual: { product: { priceString:'£59.99', introPrice:{ price:1, periodUnit:'DAY', periodNumberOfUnits:7, cycles:1 } } },
}, reference);
assert.equal(live.monthly.price, '€11,99');
assert.equal(live.monthly.priceSource, 'store');
assert.equal(live.monthly.trialDays, 7);
assert.equal(live.annual.trialDays, 0, 'A paid introductory discount is not a free trial');
assert.equal(buildPaywallDisplayPlans({ monthly:{product:{priceString:'$9.99'}} }, reference).monthly.trialDays, 0);
console.log('PASS reference USD display, live localized-price precedence and honest trial metadata');

const forbidden = /what still needs to be connected|metal tier|save plan preference|current preview access|OpenAI API Key|RevenueCat.{0,35}(?:key|missing|connect)|(?:enter|add|missing|configure).{0,40}(?:API key|sk-|app config|Firebase|RevenueCat)|not configured|in Firebase|development build|TestFlight|Expo Go|expo\.extra\.|Managed AI connected|Device AI key active|owner narration|إضافة تسجيل المدرب/i;
const violations = [];
function scan(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const target = path.join(dir, entry.name);
    if(entry.isDirectory()) { scan(target); continue; }
    if(!/\.(tsx|jsx|js)$/.test(entry.name)) continue;
    const source = ts.createSourceFile(target, fs.readFileSync(target,'utf8'), ts.ScriptTarget.Latest, true);
    function visit(node) {
      if((ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)||ts.isJsxText(node)||ts.isTemplateHead(node)||ts.isTemplateMiddle(node)||ts.isTemplateTail(node)) && forbidden.test(node.text)) {
        violations.push(`${path.relative(root,target)}:${source.getLineAndCharacterOfPosition(node.pos).line+1}: ${node.text.slice(0,130)}`);
      }
      ts.forEachChild(node,visit);
    }
    visit(source);
  }
}
for (const dir of ['app','components','src/components']) scan(path.join(root,dir));
assert.deepEqual(violations, [], `Student-facing configuration copy:\n${violations.join('\n')}`);
console.log('PASS no developer/setup instructions in active-screen string literals');
