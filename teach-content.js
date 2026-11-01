(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    root.SodiumTeachContent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const SOURCES = {
        edelman: { label: 'Edelman 1958', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1062793/', cite: 'Edelman IS, et al. J Clin Invest 1958;37:1236–56.' },
        watson: { label: 'Watson 1980', url: 'https://pubmed.ncbi.nlm.nih.gov/6986753/', cite: 'Watson PE, et al. Am J Clin Nutr 1980;33:27–39.' },
        rohr: { label: 'Rohrscheib 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8784663/', cite: 'Rohrscheib M, … Tzamaloukas AH. Edelman Revisited. Front Med 2022.' },
        sterns: { label: 'Sterns 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10843202/', cite: 'Sterns RH, et al. Treatment Guidelines for Hyponatremia: Stay the Course. CJASN 2024;19:129–135.' },
        ndt: { label: 'NDT 2024', url: 'https://academic.oup.com/ndt/article/39/10/1583/7713921', cite: 'Spasovski G. Hyponatraemia—treatment standard 2024. NDT 2024;39:1583–92.' },
        ndtFix: { label: 'NDT 2026 更正', url: 'https://academic.oup.com/ndt/advance-article/doi/10.1093/ndt/gfag149/8725240', cite: 'Correction to Hyponatraemia—treatment standard 2024（僅更正 Figure 2）。NDT 2026.' },
        ese: { label: 'ESE 2014', url: 'https://academic.oup.com/ejendo/article/170/3/G1/6668028', cite: 'Spasovski G, et al. ESE/ESICM/ERBP guideline on hyponatraemia. Eur J Endocrinol 2014;170:G1–47.' },
        furst: { label: 'Furst 2000', url: 'https://doi.org/10.1097/00000441-200004000-00007', cite: 'Furst H, et al. The urine/plasma electrolyte ratio: a predictive guide to water restriction. Am J Med Sci 2000;319:240–4.' },
        hillier: { label: 'Hillier 1999', url: 'https://pubmed.ncbi.nlm.nih.gov/10225241/', cite: 'Hillier TA, et al. Hyponatremia: evaluating the correction factor for hyperglycemia. Am J Med 1999;106:399–403.' },
        lindner: { label: 'Lindner 2012', url: 'https://doi.org/10.1093/ndt/gfr428', cite: 'Lindner G, et al. Osmotic diuresis due to urea as the cause of hypernatraemia in critically ill patients. NDT 2012.' },
        sfe: { label: 'SfE 2018', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6013691/', cite: 'Baldeweg SE, et al. Endocr Connect 2018;7:G8–G11（已知 AVP-D 住院成人的矯正速度）。' },
        aafp: { label: 'AAFP 2023', url: 'https://www.aafp.org/pubs/afp/issues/2023/1100/sodium-disorders-hyponatremia-hypernatremia.html', cite: 'Miller NE, et al. Diagnosis and management of sodium disorders. Am Fam Physician 2023;108:476–486.' },
        yun: { label: 'Yun 2023', url: 'https://www.kjim.org/journal/view.php?number=170760', cite: 'Yun G, et al. Evaluation and management of hypernatremia in adults. Korean J Intern Med 2023;38:290–302.' }
    };

    // 每個情境都由 ClinicalSodiumModel 即時計算；expect 由 tests/teach.test.js 核對，內文數字改動時要一起改。
    const CASES = [
        {
            id: 'siadh',
            title: '中風後 SIADH，生理食鹽水反而更低',
            tag: '低血鈉・尿液濃縮',
            stem: '78 歲男性，左側 MCA 梗塞後 3 週，鼻胃管灌食，體液近正常。Na 124 mmol/L，無急性神經學惡化。尿滲透壓 610、尿 Na 130、尿 K 60 mmol/L，24 小時尿量 1300 mL。TSH 與 cortisol 已正常。',
            facts: ['165 cm／58 kg', '1.0 kcal/mL 配方 1500 kcal，自由水 1260 mL', '沖管水 600 mL/day', '配方鈉 900、鉀 1500 mg/1000 kcal'],
            question: '住院醫師想開 2 L 生理食鹽水。尿 Na＋K 190 mmol/L 代表什麼？',
            base: { age: 78, sex: 'male', heightCm: 165, weightKg: 58, volumeStatus: 'normal', baselineNa: 124, serumPotassium: 4.1, calories: 1500, formulaVolumeMl: 1500, formulaFreeWaterMl: 1260, formulaSodiumMgPer1000Kcal: 900, formulaPotassiumMgPer1000Kcal: 1500, flushWaterMl: 600, urineMeasuredMl: 1300, urineMeasuredHours: 24, urineSodium: 130, urinePotassium: 60 },
            scenarios: [
                { label: '目前處方', patch: {}, expect: { na: 120.6, delta: -3.4 } },
                { label: '額外食鹽 3 g', patch: { extraSaltGrams: 3 }, expect: { na: 122.4, delta: -1.6 } },
                { label: '沖管水減為 150 mL', patch: { flushWaterMl: 150 }, expect: { na: 122.7, delta: -1.3 } },
                { label: '減沖管水＋食鹽 3 g', patch: { flushWaterMl: 150, extraSaltGrams: 3 }, expect: { na: 124.5, delta: 0.5 } },
                { label: '0.9% NaCl 2 L，尿量不變', patch: { ivWaterMl: 2000, ivSodiumMeq: 308 }, expect: { na: 122.0, delta: -2.0 } },
                { label: '0.9% NaCl 2 L，全部隨尿排出', patch: { ivWaterMl: 2000, ivSodiumMeq: 308, urineMeasuredMl: 3300 }, expect: { na: 118.1, delta: -5.9 } }
            ],
            read: [
                '尿 Na＋K 190 mmol/L 高於生理食鹽水的 154 mmol/L。若這 2 L 被排掉，308 mEq 的鈉換來 380 mEq 的尿陽離子流失，水卻留下：血鈉再掉 2.5（−3.4 → −5.9），這就是 desalination。',
                'Furst ratio = 190 ÷ 124 ≈ 1.5。大於 1 時，單靠限水很難把血鈉拉回來；這裡把沖管水減 450 mL 也只改善約 2 mmol/L。',
                '工具會顯示「尿量增加反而使血鈉下降」，因此這位病人沒有警戒尿速。要注意的是尿量減少或尿液轉稀。'
            ],
            plan: [
                '先處理可逆病因與藥物（SSRI、carbamazepine 等），不要以 0.9% NaCl 當主要治療。',
                '減少可省的自由水；配方本身就帶 1260 mL 水，可與營養師討論高濃度配方。',
                '第二線：ESE 2014 列 urea 0.25–0.5 g/kg/day 或低劑量 loop＋口服 NaCl。NDT 2024 另把 vaptan 列為有實證的選項、SGLT2i 可考慮；ESE 2014 則不建議 vaptan，兩者立場不同。',
                'NDT 2026 更正 Figure 2：限水前提是 GFR >30；尿量 <500 mL 或 Na 24 小時升幅 <2 時才用藥。'
            ],
            pitfall: '只看「血鈉低就補鹽」。上表 3 g 食鹽只讓 Na 多 1.8 mmol/L，這是情境比較，不是建議劑量。',
            src: ['ndt', 'ndtFix', 'ese', 'furst', 'rohr']
        },
        {
            id: 'aquaresis',
            title: 'Thiazide 低血鈉，補液後尿量暴增',
            tag: '低血鈉・高 ODS 風險',
            stem: '72 歲女性，長期 thiazide，近兩週進食差後改管灌，入院前已停藥。Na 116、K 2.8 mmol/L，營養不良，體液不足。意識清楚但倦怠，無抽搐。過去 8 小時尿量 200 mL，尿 Na 18、尿 K 22 mmol/L。',
            facts: ['152 cm／42 kg（平常 45 kg）', '配方 1000 kcal，自由水 840 mL', '沖管水 400 mL/day', 'KCl 60 mEq/day 與 0.9% NaCl 1 L 為計畫中處置'],
            question: '目前尿速看起來很安全。為什麼這正是最危險的時候？',
            base: { age: 72, sex: 'female', heightCm: 152, weightKg: 42, dryWeightKg: 45, volumeStatus: 'depleted', baselineNa: 116, serumPotassium: 2.8, hypokalemia: true, malnutrition: true, recentDiureticChange: true, calories: 1000, formulaFreeWaterMl: 840, formulaSodiumMgPer1000Kcal: 900, formulaPotassiumMgPer1000Kcal: 1500, flushWaterMl: 400, urineMeasuredMl: 200, urineMeasuredHours: 8, urineSodium: 18, urinePotassium: 22 },
            scenarios: [
                { label: '目前處方（尿 25 mL/h）', patch: {}, expect: { na: 119.4, delta: 3.4 } },
                { label: '加 KCl 60 mEq', patch: { otherPotassiumMeq: 60 }, expect: { na: 122.1, delta: 6.1 } },
                { label: 'KCl＋0.9% NaCl 1 L', patch: { otherPotassiumMeq: 60, ivWaterMl: 1000, ivSodiumMeq: 154 }, expect: { na: 123.0, delta: 7.0 } },
                { label: '同上，但尿量變 75 mL/h', patch: { otherPotassiumMeq: 60, ivWaterMl: 1000, ivSodiumMeq: 154, urineMeasuredMl: 600 }, expect: { na: 128.2, delta: 12.2 } }
            ],
            read: [
                'KCl 也會升血鈉：鉀與鈉在 Edelman 式中同在分子。單是 60 mEq KCl 就多 2.7 mmol/L，開立時要算進去。',
                '血容量恢復、thiazide 作用消退後，ADH 刺激解除，稀釋尿會突然大量排出（aquaresis），血鈉可每小時上升超過 2 mmol/L。尿速外推抓不到這個轉折。',
                '尿量只增為 3 倍，24 小時變化就從 +7.0 跳到 +12.2。補液後工具算出 +6 的警戒尿速僅 15 mL/h，目前已超過；+8 的警戒尿速 35 mL/h，就是該提早抽血的床邊數字。'
            ],
            plan: [
                'Na <120 工具會提示依急症流程評估；若有嚴重症狀，先走 3% NaCl 流程，不要依此表處置。',
                '低血鉀＋營養不良屬高 ODS 風險：US/Irish 專家建議 24 小時不超過 8 mmol/L，每日目標 4–6 mmol/L。',
                '每小時記尿量，尿量上升就複驗血鈉，同時驗尿滲透壓或尿比重。',
                '超過上限時及早與專家討論：ESE 2014 列 10 mL/kg 無電解質水 1 小時以上（這位約 420 mL），或 desmopressin 2 µg IV，間隔不短於 8 小時。'
            ],
            pitfall: '把「最近尿速」當成未來尿速。工具用它做中心情境，再用警戒尿速監測，不是在預測尿量。',
            src: ['sterns', 'ese', 'ndt', 'edelman']
        },
        {
            id: 'lowsolute',
            title: '低熱量配方＋大量沖管水',
            tag: '低血鈉・水與溶質',
            stem: '84 歲女性，長期臥床，40 kg，管灌 800 kcal/day，家屬習慣多沖水，沖管水約 1600 mL/day。Na 127 mmol/L，無症狀。尿滲透壓 95，尿 Na 20、尿 K 15 mmol/L，24 小時尿量 1400 mL。',
            facts: ['150 cm／40 kg，營養不良', '配方 800 kcal，自由水 670 mL', '配方鈉 800、鉀 1400 mg/1000 kcal', '體液近正常'],
            question: '團隊提議鹽 2 g/day。與減少沖管水相比，哪個槓桿比較大？',
            base: { age: 84, sex: 'female', heightCm: 150, weightKg: 40, volumeStatus: 'normal', baselineNa: 127, serumPotassium: 3.9, malnutrition: true, calories: 800, formulaFreeWaterMl: 670, formulaSodiumMgPer1000Kcal: 800, formulaPotassiumMgPer1000Kcal: 1400, flushWaterMl: 1600, urineMeasuredMl: 1400, urineMeasuredHours: 24, urineSodium: 20, urinePotassium: 15 },
            scenarios: [
                { label: '目前處方', patch: {}, expect: { na: 126.9, delta: -0.1 } },
                { label: '額外食鹽 2 g', patch: { extraSaltGrams: 2 }, expect: { na: 128.5, delta: 1.5 } },
                { label: '沖管水減 1000 mL', patch: { flushWaterMl: 600 }, expect: { na: 133.6, delta: 6.6 } },
                { label: '減水＋配方增為 1200 kcal', patch: { calories: 1200, formulaFreeWaterMl: 1000, flushWaterMl: 600 }, expect: { na: 132.7, delta: 5.7 } }
            ],
            read: [
                '尿液很稀（Na＋K 只有 35 mmol/L）：腎臟正努力排水，問題是水太多、溶質太少，不是鈉不夠。',
                '同一位病人，減 1000 mL 水（+6.6）的效果是 2 g 鹽（+1.5）的 4 倍多。先看水，再談鹽。',
                '工具把尿量固定在外推值，但增加配方後溶質增加，尿量通常也會增加。實際升幅可能高於表中數字，這也是工具的盲點。'
            ],
            plan: [
                '減少不必要的沖管水，並把家屬實際給水量寫進 I/O。',
                '依營養目標調整熱量與蛋白質，補足溶質，不是只加鹽。',
                '血鈉雖不低於 120，工具仍因營養不良標示 ODS 風險；減水＋補溶質同時進行時要提早複驗。'
            ],
            pitfall: '把高劑量的鹽當作低溶質低血鈉的主要治療，或只改配方卻忘了問實際沖水量。',
            src: ['rohr', 'ese', 'ndt']
        },
        {
            id: 'hypernatremia',
            title: '高蛋白濃縮配方的高血鈉',
            tag: '高血鈉・尿素利尿',
            stem: '70 歲男性，頭部外傷後無法表達口渴，1.5 kcal/mL 高蛋白配方 1800 kcal/day，發燒中。Na 152 mmol/L，血壓穩定。BUN 78、Cr 1.1 mg/dL，24 小時尿量 2600 mL，尿滲透壓 620，尿 Na 40、尿 K 30 mmol/L。',
            facts: ['170 cm／65 kg', '配方 1200 mL，標示自由水 910 mL', '沖管水 200 mL/day', '不可見水分流失調高為 800／1200／1600 mL'],
            question: '尿量 2.6 L 看起來「尿很好」。為什麼血鈉還在升？',
            base: { age: 70, sex: 'male', heightCm: 170, weightKg: 65, volumeStatus: 'normal', baselineNa: 152, serumPotassium: 4.2, calories: 1800, formulaVolumeMl: 1200, formulaFreeWaterMl: 910, formulaSodiumMgPer1000Kcal: 800, formulaPotassiumMgPer1000Kcal: 1300, flushWaterMl: 200, urineMeasuredMl: 2600, urineMeasuredHours: 24, urineSodium: 40, urinePotassium: 30, insensibleLossLowMl: 800, insensibleLossMl: 1200, insensibleLossHighMl: 1600 },
            scenarios: [
                { label: '目前處方', patch: {}, expect: { na: 164.4, delta: 12.4 } },
                { label: '誤把總體積當自由水', patch: { formulaFreeWaterMl: 1200 }, expect: { na: 162.8, delta: 10.8 } },
                { label: '沖管水增為 1700 mL', patch: { flushWaterMl: 1700 }, expect: { na: 156.2, delta: 4.2 } },
                { label: '沖管水增為 3200 mL', patch: { flushWaterMl: 3200 }, expect: { na: 148.7, delta: -3.3 } },
                { label: '沖管水增為 5200 mL', patch: { flushWaterMl: 5200 }, expect: { na: 139.5, delta: -12.5 } }
            ],
            read: [
                '溶質排出 620 × 2.6 ≈ 1600 mOsm/day（≥1000），屬滲透性利尿；BUN 高而尿 Na＋K 只有 70，指向尿素。',
                '電解質自由水清除 EFWC = 2600 × (1 − 70/152) ≈ 1400 mL/day。這些尿是在排水，算 EFWC 時用尿 Na＋K，不用尿滲透壓。',
                '把總體積 1200 mL 當自由水，會多算 290 mL 水，血鈉少估 1.6 mmol/L，而且誤差每天累積。',
                '工具的警示依起始血鈉分流：目前處方的 +12.4 顯示為「高血鈉預估明顯惡化」，不是過度矯正；沖管水 5200 mL 的 −12.5 則顯示下降可能過快。'
            ],
            plan: [
                '休克或灌流不足時先給等張晶體液，穩定後才算自由水。',
                '水量 = 既有缺水（TBW 35.9 L × (152/140 − 1) ≈ 3 L）＋持續流失（EFWC＋不可見），只補缺水量不夠。',
                '矯正速度：≤0.5 mmol/L/h；24 小時下降上限，SfE 為 10、AAFP 與 Yun 為 12 mmol/L。上表 5200 mL 的 −12.5 已超過。',
                '與營養師評估蛋白質負荷與配方濃度，並排除血糖造成的滲透性利尿。'
            ],
            pitfall: '只加鹽的工具不等於只有低血鈉能用；也不要看到尿量多就以為腎臟在保護血鈉。',
            src: ['lindner', 'sfe', 'aafp', 'yun']
        },
        {
            id: 'glucose',
            title: '血糖 480 時的血鈉 126',
            tag: '高血糖・起點判讀',
            stem: '66 歲男性，第 2 型糖尿病，新開始管灌 3 天。Na 126、血糖 480 mg/dL，無酮酸中毒，意識清楚。24 小時尿量 2800 mL，尿 Na 45、尿 K 30 mmol/L。即將開始胰島素滴注。',
            facts: ['168 cm／62 kg', '配方 1500 kcal，自由水 1130 mL', '沖管水 300 mL/day', '已勾選「預期血糖明顯變化」'],
            question: '這是需要加鹽的低血鈉嗎？',
            base: { age: 66, sex: 'male', heightCm: 168, weightKg: 62, volumeStatus: 'normal', baselineNa: 126, glucoseMgDl: 480, glucoseExpectedToChange: true, serumPotassium: 4.6, calories: 1500, formulaFreeWaterMl: 1130, formulaSodiumMgPer1000Kcal: 900, formulaPotassiumMgPer1000Kcal: 1500, flushWaterMl: 300, urineMeasuredMl: 2800, urineMeasuredHours: 24, urineSodium: 45, urinePotassium: 30 },
            scenarios: [
                { label: '目前處方', patch: {}, expect: { na: 132.8, delta: 6.8 } },
                { label: '額外食鹽 3 g', patch: { extraSaltGrams: 3 }, expect: { na: 134.6, delta: 8.6 } }
            ],
            read: [
                '校正血鈉參考 132.1（1.6）～135.1（2.4）mmol/L。這主要是高血糖把水拉出細胞造成的稀釋，不是鈉不足。',
                '模型起點仍是實測 126，校正值只作參考。+6.8 來自滲透性利尿的外推，不等於血糖下降造成的變化。',
                '胰島素開始後，血糖下降會讓水回到細胞內，實測血鈉上升；尿糖減少後尿量也會改變。兩者都不在模型內，資料完整度因此為低。'
            ],
            plan: [
                '先處理血糖與容量，不因實測 126 而加鹽；上表加 3 g 後已超過 +8。',
                '血糖下降期間以實測血鈉配合血糖一起追蹤，血糖穩定後再重新填入工具。',
                '血糖 >400 mg/dL 時線性校正的不確定性更高，工具會顯示這項警示。'
            ],
            pitfall: '把校正血鈉填進「最近血鈉」欄位：模型的起點必須是實測值。',
            src: ['hillier', 'rohr']
        },
        {
            id: 'gate',
            title: 'AKI 少尿到開始 CRRT',
            tag: '適用範圍・停止條件',
            stem: '68 歲男性，敗血症 AKI，水腫，體重比平常多 5 kg。Na 128 mmol/L，Cr 3.4 mg/dL，過去 12 小時尿量 150 mL，尿 Na 40、尿 K 25 mmol/L。隔天無尿，再隔天開始 CRRT。',
            facts: ['172 cm／75 kg（平常 70 kg）', '配方 1400 kcal，自由水 1050 mL', '沖管水 300 mL/day', '已勾選 AKI、少尿、輸出不穩'],
            question: '三天內，這個工具的答案該怎麼變？',
            base: { age: 68, sex: 'male', heightCm: 172, weightKg: 75, dryWeightKg: 70, volumeStatus: 'overloaded', baselineNa: 128, creatinine: 3.4, egfr: 18, aki: true, oliguria: true, unstableOutput: true, calories: 1400, formulaFreeWaterMl: 1050, formulaSodiumMgPer1000Kcal: 900, formulaPotassiumMgPer1000Kcal: 1500, flushWaterMl: 300, urineMeasuredMl: 150, urineMeasuredHours: 12, urineSodium: 40, urinePotassium: 25 },
            scenarios: [
                { label: '第 1 天：少尿', patch: {}, expect: { na: 129.5, delta: 1.5 } },
                { label: '第 2 天：尿量 0', patch: { urineMeasuredMl: 0 }, expect: { blocked: true } },
                { label: '第 3 天：CRRT', patch: { crrt: true }, expect: { blocked: true } }
            ],
            read: [
                '第 1 天有數字，但範圍放寬到 ±30%，資料完整度為低。水腫也使 Watson TBW 偏離實際值。數字小不代表可靠。',
                '第 2、3 天工具拒絕給中心值，只留鈉攝取計算。這是設計，不是故障。',
                '透析時，血鈉主要由透析液與清除率決定，平衡式不再成立。'
            ],
            plan: [
                '少尿期把重點放在水與鈉的總量，每日或更密集驗血鈉。',
                '無尿或 CRRT 後，血鈉目標與下降速度交由透析處方處理。',
                'AKI 恢復期尿量可能大增，恢復後要重新填入實測尿量與尿電解質。'
            ],
            pitfall: '為了得到數字，把尿量 0 改填成 1，或取消勾選 CRRT。安全閘門擋下的是模型的前提，不是輸入格式。',
            src: ['rohr']
        }
    ];

    const QUIZ = [
        { level: '基礎', stem: '1 g NaCl 約含多少鈉？', options: ['約 1000 mg，43.5 mEq', '約 393 mg，17.1 mEq', '約 607 mg，26.4 mEq', '約 393 mg，10 mEq'], answer: 1, why: 'NaCl 分子量 58.44、鈉 22.99，鈉占約 39.3%：393 mg ÷ 22.99 ≈ 17.1 mEq。', src: [] },
        { level: '基礎', stem: '1.5 kcal/mL 配方 1200 mL/day，標示自由水 910 mL。「配方自由水」欄位應填？', options: ['1200 mL', '1800 mL', '910 mL', '不必填，工具會自行估算'], answer: 2, why: '配方體積不等於自由水；濃度越高，含水比例越低。請依產品標示填寫，這也是必填欄位。', src: [] },
        { level: '基礎', stem: '下列何者「不是」計算 24 小時血鈉的必要資料？', options: ['Creatinine', '最近實測尿量與收集時數', '最近尿鈉與尿鉀', '配方自由水'], answer: 0, why: 'Creatinine 與 eGFR 只作風險提示，不用來推算排鈉。其他三項缺一都不會顯示中心值。', src: [] },
        { level: '基礎', stem: '下列哪一種情況，工具會停止顯示血鈉中心值？', options: ['AKI 少尿但仍有尿', '血糖 480 mg/dL', '基準血鈉超過 24 小時', '正在接受 CRRT'], answer: 3, why: '透析、CRRT、無尿與未成年會阻擋。AKI、高血糖、舊檢體只降低可信度並顯示警示。', src: ['rohr'] },
        { level: '基礎', stem: '下列何者「不是」滲透性去髓鞘（ODS）的傳統高風險因子？', options: ['Na ≤105 mmol/L', '低血鉀', '第 2 型糖尿病', '晚期肝病'], answer: 2, why: '高風險因子為 Na ≤105、低血鉀、酒精使用問題、營養不良、晚期肝病。', src: ['sterns'] },
        { level: '基礎', stem: '慢性低血鈉 Na ≤120，且有低血鉀與營養不良。依 US/Irish 專家建議，任一 24 小時的上升上限是？', options: ['8 mmol/L', '12 mmol/L', '18 mmol/L', '不必設限'], answer: 0, why: '高風險：≤8/24 h，每日目標 4–6。一般風險：10–12/24 h、18/48 h。', src: ['sterns'] },
        { level: '基礎', stem: '結果顯示情境範圍 121.5–127.3 mmol/L、資料完整度「高」。正確的解讀是？', options: ['95% 信賴區間', '模型準確度高', '實際血鈉一定落在範圍內', '必要資料齊全，範圍只是敏感度情境'], answer: 3, why: '完整度只反映資料與警示數量；範圍來自尿量、尿電解質 ±15–30% 與不可見流失上下限，都不是統計區間。', src: [] },
        { level: '基礎', stem: '過去 8 小時尿量 300 mL。工具的尿速與 24 小時外推是？', options: ['300 mL/h，7200 mL', '37.5 mL/h，900 mL', '12.5 mL/h，300 mL', '37.5 mL/h，300 mL'], answer: 1, why: '300 ÷ 8 = 37.5 mL/h，× 24 = 900 mL。收集時段少於 6 小時，工具會提醒外推誤差大。', src: [] },
        { level: '基礎', stem: '其他條件不變，低血鉀病人補 KCl 對血鈉的預期影響是？', options: ['不影響，鉀不在血鈉公式內', '下降，因為鉀進細胞', '上升，鉀與鈉同在 Edelman 式分子', '只有靜脈給予才有影響'], answer: 2, why: '公式分子是可交換 Na＋K。補鉀時常被忽略，也是過度矯正的來源之一。', src: ['edelman', 'rohr'] },
        { level: '基礎', stem: 'Na 130、血糖 400 mg/dL。工具顯示的校正血鈉參考範圍是？', options: ['134.8–137.2 mmol/L', '130–132.4 mmol/L', '137.2–140 mmol/L', '126–128 mmol/L'], answer: 0, why: '(400 − 100)/100 = 3；130 + 1.6×3 = 134.8，130 + 2.4×3 = 137.2。校正值不取代模型起點。', src: ['hillier'] },

        { level: '高階', stem: '70 歲男性，170 cm、65 kg。若其他收支不變，只加 3 g NaCl，24 小時血鈉約多多少？', options: ['+0.6 mmol/L', '+5.0 mmol/L', '+3.2 mmol/L', '+1.6 mmol/L'], answer: 3, why: 'Watson TBW = 2.447 − 0.09516×70 + 0.1074×170 + 0.3362×65 ≈ 35.9 L；3 g ≈ 51.3 mEq；1.11 × 51.3 ÷ 35.9 ≈ 1.6。', src: ['watson', 'edelman'] },
        { level: '高階', stem: 'SIADH，尿 Na＋K 190 mmol/L，TBW 32 L。給 2 L 0.9% NaCl 且全部隨尿排出，淨效應是？', options: ['淨陽離子 +308 mEq，血鈉升約 10', '淨陽離子 −72 mEq、水不變，血鈉降約 2.5', '淨陽離子 0，血鈉不變', '水 +2 L，血鈉降約 8'], answer: 1, why: '進 308 mEq；出 2 L × 190 = 380 mEq；淨 −72。1.11 × 72 ÷ 32.2 ≈ 2.5。尿液比輸液濃就會 desalination。', src: ['rohr'] },
        { level: '高階', stem: '同一位病人 Na 124，Furst ratio 約 1.5，eGFR 正常。下列處置最合理？', options: ['不能單靠限水，及早規劃第二線治療', '嚴格限水 1 L，一週後再評估', '增加 0.9% NaCl 輸注量', '停止所有管灌'], answer: 0, why: 'Furst >1 限水難奏效。第二線依 ESE 2014 為 urea 或 loop＋NaCl；vaptan 的立場 NDT 2024 與 ESE 2014 不同。', src: ['furst', 'ese', 'ndt'] },
        { level: '高階', stem: 'Na 116、低血鉀、營養不良。補液後尿速從 25 升到 75 mL/h，工具估計 24 小時 +12.2 mmol/L。最優先的下一步？', options: ['尿量好轉，維持原處方', '繼續 KCl，明早再驗', '立即複驗血鈉與尿液濃度，評估停止補液與是否需再降', '加鹽以對抗尿鈉流失'], answer: 2, why: '這是 aquaresis 的樣子，且高風險上限為 8。外推值未必成真，所以要先抽血確認，並檢視所有鈉鉀來源。', src: ['sterns', 'ese'] },
        { level: '高階', stem: '低溶質病人（工具算出）：加鹽 2 g 為 +1.5，沖管水減 1000 mL 為 +6.6。下列敘述最正確？', options: ['加鹽效果比較安全，應優先加鹽', '工具算出 +6.6，所以實際絕不會更高', '兩者都無效，應給生理食鹽水', '水是較大的槓桿；補溶質後尿量可能增加，實際可能更高'], answer: 3, why: '工具固定尿量。溶質增加時尿量常隨之增加，要對照警戒尿速提早複驗。', src: ['rohr'] },
        { level: '高階', stem: 'Na 124，其他收支淨值為 0。尿 Na＋K 為 130 mmol/L（高於血鈉）。尿量增加時，模型的血鈉方向是？', options: ['下降，因為尿比血濃', '上升，因為 130 仍低於等效濃度（124＋25.6）÷1.11 ≈ 135', '不變', '無法判斷，工具會阻擋'], answer: 1, why: '比較對象不是血鈉，而是等效陽離子濃度。多數時候 >135 才會讓尿量增加變成血鈉下降，實際正負號取決於 A − B·C。', src: ['rohr'] },
        { level: '高階', stem: '高血鈉 Na 152，沖管水增至 5200 mL 後工具估 −12.5 mmol/L，顯示高風險。工具對高血鈉下降用 10 與 12 兩級警示，理由是？', options: ['來源上限不同：SfE 為 10（已知 AVP-D），AAFP、Yun 為 12；0.5 mmol/L/h 連續 24 小時也是 12', '10 是低血鈉上限，12 是高血鈉上限', '兩者都是實測研究得出的 ODS 閾值', '10 用於急性、12 用於慢性高血鈉'], answer: 0, why: '現有來源沒有一致的單一數字，所以超過 10 只提醒放慢，超過 12 才標高風險。SfE 僅針對已知 AVP-D 的住院成人，套用到管灌病人要留意；+6／+8 則是沿用低血鈉門檻，並無高血鈉文獻依據。', src: ['sfe', 'aafp', 'yun'] },
        { level: '高階', stem: '尿量 2600 mL、尿 Na 40、尿 K 30、血鈉 152，尿滲透壓 620。電解質自由水清除約多少？', options: ['−1600 mL/day，腎臟正在保水', '0 mL/day，尿液等張', '約 +1400 mL/day', '約 +2600 mL/day'], answer: 2, why: '2600 × (1 − 70/152) ≈ 1400 mL/day。尿滲透壓高是尿素造成，用它判斷會誤以為腎臟在保水。', src: ['lindner', 'yun'] },
        { level: '高階', stem: 'Na 126、血糖 480，準備開始胰島素。工具估 +6.8。下列何者正確？', options: ['填校正血鈉 135 當起點更準', '+6.8 已涵蓋胰島素的效果', '先加鹽，再開胰島素', '起點仍填實測值；血糖下降的水分移動不在模型內，要併同血糖追蹤'], answer: 3, why: '模型起點是實測血鈉，校正值僅供參考。血糖快速變化時預估不可靠，工具也會顯示這項警示。', src: ['hillier'] },
        { level: '高階', stem: '50 kg 高 ODS 風險病人，Na 112，18 小時內升至 121，尿量仍多。下列處置符合 ESE 2014 與 Sterns 的立場？', options: ['未達 10 mmol/L，不用處理', '與專家討論再降：約 500 mL 無電解質水 1 小時以上，或 desmopressin 2 µg IV（間隔 ≥8 h）', '給 3% NaCl 穩定血鈉', '等症狀出現再處理'], answer: 1, why: '高風險上限為 8。再降在極高風險族群最有依據；ESE 列 10 mL/kg 與 desmopressin，兩者都要諮詢專家。', src: ['ese', 'sterns'] }
    ];

    const MAP = {
        center: ['管灌鈉與水', '先看水，再談鹽'],
        branches: [
            {
                title: '能不能用', color: '#a61b13', leaves: [
                    '成人、非透析、仍有尿',
                    '透析／CRRT／無尿：停止',
                    'Na <120 或 >160、神經症狀：走急症流程',
                    '工具不推薦鹽量'
                ]
            },
            {
                title: '要填什麼', color: '#0f6b78', leaves: [
                    '實測血鈉（不是校正值）',
                    '配方自由水（不是總體積）',
                    '實測尿量＋收集時數',
                    '最近尿 Na、尿 K',
                    '不預測尿量'
                ]
            },
            {
                title: '模型怎麼算', color: '#5a4fa2', leaves: [
                    'Na = 1.11 × (Na＋K)/TBW − 25.6',
                    '1 g NaCl = 17.1 mEq',
                    'KCl 也會升血鈉',
                    'Watson TBW：水腫、消瘦不準',
                    '範圍 ≠ 信賴區間'
                ]
            },
            {
                title: '低血鈉分型', color: '#26734d', leaves: [
                    '尿濃、Na＋K 高：SIADH 型，食鹽水可能更低',
                    '尿稀、Na＋K 低：水多或低溶質',
                    '容量不足、尿 Na 低：補液後小心 aquaresis',
                    '血糖高：先處理血糖'
                ]
            },
            {
                title: '調整槓桿', color: '#8a5a00', leaves: [
                    '沖管水、其他腸內水',
                    '配方濃度與熱量',
                    '鹽、鉀都算陽離子',
                    'SIADH 第二線：urea、loop＋NaCl',
                    'Vaptan：NDT 2024 與 ESE 2014 立場不同'
                ]
            },
            {
                title: '矯正上限', color: '#a61b13', leaves: [
                    '一般風險：10–12/24 h、18/48 h',
                    '高 ODS 風險：≤8/24 h，目標 4–6',
                    '高風險：Na ≤105、低鉀、酒精、營養不良、晚期肝病',
                    '超限：諮詢專家，水 10 mL/kg 或 DDAVP 2 µg'
                ]
            },
            {
                title: '高血鈉', color: '#b4531a', leaves: [
                    '休克先給等張液',
                    '缺水量＋EFWC＋不可見流失',
                    '高蛋白配方：尿素利尿',
                    '≤0.5 mmol/L/h，10–12/24 h',
                    '工具：下降 >10 注意、>12 高風險'
                ]
            },
            {
                title: '追蹤', color: '#2d6a9f', leaves: [
                    '比對每小時尿量與警戒尿速',
                    '尿量上升就提早驗血鈉',
                    'AKI、停藥、改輸液後重填',
                    '血鈉實測值永遠優先'
                ]
            }
        ]
    };

    return Object.freeze({ SOURCES, CASES, QUIZ, MAP });
});
