const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const model = require('../clinical-model.js');
const { SOURCES, CASES, QUIZ, MAP } = require('../teach-content.js');

const root = join(__dirname, '..');
const NOW = '2026-11-01T10:00';
const SAMPLE = '2026-11-01T08:00';

function run(item, patch = {}) {
    return model.predictPlasmaSodium({
        urineMeasuredHours: 24, insensibleLossLowMl: 500, insensibleLossMl: 800, insensibleLossHighMl: 1200,
        flushWaterMl: 0, extraSaltGrams: 0, ...item.base, ...patch,
        baselineSampleLocal: SAMPLE, urineSampleLocal: SAMPLE, nowLocal: NOW
    });
}
const round = (value) => Math.round(value * 10) / 10;
const caseById = (id) => CASES.find((item) => item.id === id);

test('there are six cases and every scenario matches the engine', () => {
    assert.equal(CASES.length, 6);
    for (const item of CASES) {
        assert.ok(item.scenarios.length >= 2, item.id);
        for (const scenario of item.scenarios) {
            const result = run(item, scenario.patch);
            if (scenario.expect.blocked) {
                assert.equal(result.predictedNa, null, `${item.id} ${scenario.label}`);
                assert.ok(result.blockers.length > 0);
            } else {
                assert.equal(round(result.predictedNa), scenario.expect.na, `${item.id} ${scenario.label} Na`);
                assert.equal(round(result.deltaNa), scenario.expect.delta, `${item.id} ${scenario.label} delta`);
            }
        }
        for (const key of item.src) assert.ok(SOURCES[key], `${item.id} source ${key}`);
    }
});

test('every field a case sets can be loaded into the form', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const teach = readFileSync(join(root, 'teach.js'), 'utf8');
    const block = teach.slice(teach.indexOf('FIELD_IDS = {'), teach.indexOf('};', teach.indexOf('FIELD_IDS = {')));
    const pairs = Object.fromEntries([...block.matchAll(/(\w+): '([\w-]+)'/g)].map((m) => [m[1], m[2]]));
    for (const id of Object.values(pairs)) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
    for (const item of CASES) {
        for (const patch of [item.base, ...item.scenarios.map((s) => s.patch)]) {
            for (const key of Object.keys(patch)) assert.ok(pairs[key], `${item.id}: ${key} has no form field`);
        }
    }
});

test('teaching claims in the case text hold in the engine', () => {
    const siadh = caseById('siadh');
    assert.equal(run(siadh).urineSensitivity.naRisesWithUrine, false);

    const aq = caseById('aquaresis');
    const repleted = aq.scenarios[2].patch;
    const thresholds = run(aq, repleted).urineSensitivity.thresholds;
    assert.equal(Math.round(thresholds[0].rateMlH), 15);
    assert.equal(Math.round(thresholds[1].rateMlH), 35);
    const codes = run(aq).safetyFlags.map((flag) => flag.code);
    assert.ok(codes.includes('ods-risk') && codes.includes('urgent-assessment'));
    assert.equal(round(run(aq, { otherPotassiumMeq: 60 }).deltaNa - run(aq).deltaNa), 2.7);

    const hyper = caseById('hypernatremia');
    assert.ok(run(hyper).safetyFlags.some((flag) => flag.code === 'hypernatremia-rise-danger'));
    assert.ok(!run(hyper).safetyFlags.some((flag) => flag.message.includes('過度矯正')));
    assert.ok(run(hyper, { flushWaterMl: 5200 }).safetyFlags.some((flag) => flag.code === 'hypernatremia-fall-danger'));

    const glucose = caseById('glucose');
    assert.deepEqual(run(glucose).correctedNaRange, { low: 132.1, high: 135.1 });
    assert.equal(run(glucose).completeness, 'low');

    const gate = caseById('gate');
    assert.equal(run(gate).completeness, 'low');
    assert.equal(run(gate).rangeHigh > run(gate).rangeLow, true);
});

test('the quiz has 10 basic and 10 advanced questions with balanced answers', () => {
    assert.equal(QUIZ.length, 20);
    assert.equal(QUIZ.filter((q) => q.level === '基礎').length, 10);
    assert.equal(QUIZ.filter((q) => q.level === '高階').length, 10);
    const counts = [0, 0, 0, 0];
    for (const q of QUIZ) {
        assert.equal(q.options.length, 4, q.stem);
        assert.equal(new Set(q.options).size, 4, q.stem);
        counts[q.answer] += 1;
        for (const key of q.src) assert.ok(SOURCES[key], key);
    }
    assert.deepEqual(counts, [5, 5, 5, 5]);
});

test('quiz arithmetic is reproduced by the engine', () => {
    const correct = (index) => QUIZ[index].options[QUIZ[index].answer];
    assert.equal(Math.round(model.saltGramsToSodiumMg(1)), 393);
    assert.equal(round(model.saltGramsToSodiumMeq(1)), 17.1);
    assert.match(correct(0), /393 mg，17\.1 mEq/);

    const { low, high } = model.correctedSodiumRange(130, 400);
    assert.match(correct(9), new RegExp(`${low}–${high}`));

    const tbw = model.watsonTBW({ sex: 'male', age: 70, heightCm: 170, weightKg: 65 });
    assert.equal(round(1.11 * model.saltGramsToSodiumMeq(3) / tbw), 1.6);
    assert.match(correct(10), /\+1\.6/);

    const siadh = caseById('siadh');
    const retained = run(siadh, { ivWaterMl: 2000, ivSodiumMeq: 308, urineMeasuredMl: 3300 }).deltaNa - run(siadh).deltaNa;
    assert.equal(round(retained), -2.5);
    assert.match(correct(11), /−72 mEq/);

    assert.equal(round(run(caseById('lowsolute'), { flushWaterMl: 600 }).deltaNa), 6.6);
    assert.equal(round(run(caseById('hypernatremia'), { flushWaterMl: 5200 }).deltaNa), -12.5);
    assert.match(QUIZ[16].stem, /−12\.5/);
    assert.equal(Math.round(2600 * (1 - 70 / 152) / 100) * 100, 1400);
    assert.match(correct(17), /1400/);
});

test('urine above the serum sodium but below the equivalent pool still raises sodium with more urine', () => {
    const base = {
        age: 70, sex: 'male', heightCm: 170, weightKg: 65, baselineNa: 124, formulaFreeWaterMl: 2000, urineMeasuredMl: 1200,
        urineMeasuredHours: 24, urineSodium: 90, urinePotassium: 40, insensibleLossMl: 800,
        baselineSampleLocal: SAMPLE, urineSampleLocal: SAMPLE, nowLocal: NOW
    };
    const result = model.predictPlasmaSodium(base);
    assert.equal(result.urineSensitivity.urineCationMmolL, 130);
    assert.equal(result.urineSensitivity.naRisesWithUrine, true);
    assert.match(QUIZ[15].options[QUIZ[15].answer], /上升/);
});

test('required-field and blocker questions match the validator', () => {
    const item = caseById('siadh');
    assert.equal(run(item, { creatinine: null, egfr: null }).blockers.length, 0);
    assert.ok(run(item, { crrt: true }).blockers.length > 0);
    assert.equal(run(item, { aki: true }).blockers.length, 0);
});

test('the mind map has short, non-empty branches and the page exposes every view', () => {
    assert.ok(MAP.branches.length >= 6);
    for (const branch of MAP.branches) {
        assert.ok(branch.leaves.length >= 3, branch.title);
        assert.match(branch.color, /^#[0-9a-f]{6}$/);
    }
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    for (const view of ['tool', 'cases', 'quiz', 'map']) {
        assert.ok(html.includes(`id="view-${view}"`), view);
        assert.ok(html.includes(`id="tab-${view}"`), view);
    }
    assert.ok(html.indexOf('id="tab-map"') > html.indexOf('id="tab-quiz"'), 'mind map is the last tab');
    assert.ok(html.indexOf('teach-content.js') < html.indexOf('teach.js'));
});
