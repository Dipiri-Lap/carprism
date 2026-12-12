/* 자동차 취득세 계산기 — 브라우저 안에서만 계산(서버 전송 없음)
   근거 (2026-12-12 확인)
   - 세율: 지방세법 제12조 제1항 제2호. 비영업용 승용 1천분의 70(경자동차 1천분의 40),
     비영업용 승합·화물 등 1천분의 50(경자동차 1천분의 40), 영업용 1천분의 40
   - 과세표준: 지방세법 제10조의5 제1항 제2호. 유상승계취득은 사실상취득가격,
     신고가액이 없거나 시가표준액보다 적으면 시가표준액. 부가가치세는 사실상취득가격에서 제외(시행령 제18조 제2항 제4호)
   - 면세점: 지방세법 제17조 제1항, 취득가액 50만 원 이하는 취득세를 부과하지 않음
   - 경형자동차 감면: 지방세특례제한법 제67조 제1항, 제2항. 승용은 75만 원 이하 면제·초과 시 75만 원 공제, 승합·화물은 전액 면제, 2027-12-31까지
   - 전기자동차 감면: 같은 법 제66조 제4항. 140만 원 이하 면제·초과 시 140만 원 공제, 2026-12-31까지
     2027년 이후는 행정안전부 개정안(한도 70만 원, 2029-12-31까지)이 국회 통과 전이라 시나리오 선택으로 처리
   - 수소전기자동차 감면: 같은 법 제66조 제5항. 140만 원 한도, 2027-12-31까지
   - 하이브리드: 같은 법 제66조 제3항 감면이 2024-12-31 종료, 감면 없음
   - 다자녀 감면: 같은 법 제22조의2 제1항·제2항, 2027-12-31까지
     3명 이상: 승용(7~10인승 제외) 140만 원 이하 면제·초과 시 140만 원 공제, 승합 15인 이하·화물 1톤 이하는 면제(취득세 200만 원 초과 시 85% 감면)
     2명: 승용(7~10인승 제외) 140만 원 이하 50% 경감·초과 시 70만 원 공제, 승합·화물 50% 경감
   - 감면이 둘 이상 겹치면 감면액이 큰 것 하나만 적용: 같은 법 제180조
   - 지방교육세·농어촌특별세: 자동차 취득세에는 붙이지 않는 것으로 안내(부산시 차량등록사업소, 농어촌특별세법 제4조 제10의2) */
(function (root) {
  'use strict';

  var MAN = 10000;
  var TYPES = {
    gen:     { label: '비영업용 승용차 (휘발유·경유·LPG·하이브리드)', permille: 70, passenger: true },
    light:   { label: '경형자동차 승용 (1,000cc 미만, 길이 3.6m·너비 1.6m·높이 2.0m 이하)', permille: 40, passenger: true },
    ev:      { label: '전기자동차 승용 (고시된 차량)', permille: 70, passenger: true },
    fcev:    { label: '수소전기자동차 승용 (고시된 차량)', permille: 70, passenger: true },
    van:     { label: '비영업용 승합·화물차', permille: 50, passenger: false },
    lightvan:{ label: '경형자동차 승합·화물', permille: 40, passenger: false },
    biz:     { label: '영업용 자동차', permille: 40, passenger: false }
  };

  function floor10(v) { return Math.floor(v / 10) * 10; }

  /* input: {type, price, stdValue, period:'2026'|'2027', evScenario:'amend'|'none', children:0|2|3}
     price, stdValue: 원 단위, 부가세 제외 */
  function calculate(input) {
    var t = TYPES[input.type];
    var res = { type: input.type, label: t.label, permille: t.permille, notes: [], candidates: [] };
    var price = input.price || 0;
    var std = input.stdValue || 0;
    var base = Math.max(price, std);
    res.price = price; res.stdValue = std; res.base = base;
    res.usedStd = std > price;

    var tax = 0;
    if (base > 500000) {
      tax = floor10(base * t.permille / 1000);
    } else {
      res.notes.push('취득가액이 50만 원 이하라 취득세를 부과하지 않습니다(지방세법 제17조 제1항).');
    }
    res.tax = tax;

    var cands = [];
    if (tax > 0) {
      if (input.type === 'light') {
        cands.push({ name: '경형자동차 감면 (75만 원 한도)', amount: Math.min(tax, 750000) });
      }
      if (input.type === 'lightvan') {
        cands.push({ name: '경형자동차 감면 (승합·화물 전액 면제)', amount: tax });
      }
      if (input.type === 'ev') {
        if (input.period === '2026') {
          cands.push({ name: '전기자동차 감면 (140만 원 한도, 2026년 말까지)', amount: Math.min(tax, 1400000) });
        } else if (input.evScenario === 'amend') {
          cands.push({ name: '전기자동차 감면 (개정안 가정, 70만 원 한도)', amount: Math.min(tax, 700000) });
          res.notes.push('2027년 전기차 취득세 감면 한도 70만 원은 행정안전부 개정안이며 국회 통과를 확인하지 못한 가정값입니다.');
        } else {
          res.notes.push('현행 조문은 전기차 취득세 감면을 2026년 12월 31일까지로 정하고 있어, 연장 법률이 없으면 2027년 취득분은 감면이 없습니다.');
        }
      }
      if (input.type === 'fcev') {
        cands.push({ name: '수소전기자동차 감면 (140만 원 한도, 2027년 말까지)', amount: Math.min(tax, 1400000) });
      }
      if (input.children === 3) {
        if (t.passenger) {
          cands.push({ name: '다자녀 감면 3명 이상 (140만 원 한도)', amount: Math.min(tax, 1400000) });
        } else if (input.type === 'van') {
          cands.push({ name: '다자녀 감면 3명 이상 (면제, 취득세 200만 원 초과 시 85% 감면)', amount: tax <= 2000000 ? tax : Math.floor(tax * 0.85 / 10) * 10 });
        }
      } else if (input.children === 2) {
        if (t.passenger) {
          cands.push({ name: '다자녀 감면 2명 (50% 경감, 140만 원 초과 시 70만 원 공제)', amount: tax <= 1400000 ? Math.floor(tax * 0.5 / 10) * 10 : 700000 });
        } else if (input.type === 'van') {
          cands.push({ name: '다자녀 감면 2명 (50% 경감)', amount: Math.floor(tax * 0.5 / 10) * 10 });
        }
      }
    }
    res.candidates = cands;
    var best = null;
    cands.forEach(function (c) { if (!best || c.amount > best.amount) best = c; });
    res.reduction = best ? best.amount : 0;
    res.reductionName = best ? best.name : '';
    res.pay = Math.max(0, tax - res.reduction);
    return res;
  }

  root.CarAcqTax = { calculate: calculate, TYPES: TYPES };

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function won(v) { return Math.round(v).toLocaleString('ko-KR') + '원'; }

  function showError(msg) {
    var e = $('calcError');
    e.textContent = msg;
    e.style.display = msg ? 'block' : 'none';
    if (msg) $('calcResult').classList.remove('show');
    return false;
  }

  function toggleFields() {
    var type = $('ctype').value;
    var period = $('period').value;
    $('evScenarioField').style.display = (type === 'ev' && period === '2027') ? 'block' : 'none';
    var isNew = $('buyKind').value === 'new';
    $('priceLabel').textContent = isNew ? '차량 취득가격 (원, 부가세 제외)' : '매매 신고 가격 (원)';
    $('priceHelp').textContent = isNew
      ? '신차 견적서·계약서의 부가가치세를 뺀 공급가액이다. 개별소비세·교육세는 차량 값에 들어 있으므로 포함한다. 개인 할부이자는 넣지 않는다.'
      : '중고차 매매계약서에 적는 거래 가격이다. 아래 시가표준액이 더 높으면 시가표준액이 과세표준이 된다.';
    $('stdHelp').textContent = isNew
      ? '비워 두면 위 금액만 쓴다. 신차도 신고가액이 시가표준액보다 적으면 시가표준액이 기준이므로, 지자체 고시 금액을 알면 넣는다.'
      : '위택스나 차량등록사업소에서 확인한 이 차의 시가표준액. 비워 두면 위 금액만 쓴다.';
  }

  function readMoney(id) {
    var raw = $(id).value.replace(/[,\s원]/g, '');
    if (raw === '') return 0;
    var n = Number(raw);
    return (isFinite(n) && n >= 0) ? Math.floor(n) : NaN;
  }

  function run() {
    var type = $('ctype').value;
    var price = readMoney('price');
    var std = readMoney('stdValue');
    if (isNaN(price) || isNaN(std)) return showError('금액은 0 이상의 숫자로 넣어 주세요.');
    if (!(price > 0)) return showError('차량 취득가격을 원 단위 숫자로 넣어 주세요. 예: 30000000');
    if (price < 100000 && price > 0) return showError('원 단위로 넣어 주세요. 3,000만 원이면 30000000입니다.');
    var children = parseInt($('children').value, 10);
    if (children > 0 && type === 'biz') return showError('다자녀 감면은 양육 목적의 개인 차량에 적용되므로 영업용 자동차에는 계산하지 않습니다.');
    if (children > 0 && type === 'lightvan') return showError('경형 승합·화물은 경형자동차 감면으로 이미 전액 면제라 다자녀 감면을 따로 계산하지 않습니다.');
    showError('');

    var r = calculate({
      type: type, price: price, stdValue: std,
      period: $('period').value, evScenario: $('evScenario').value, children: children
    });

    $('resMain').textContent = '납부할 취득세는 ' + won(r.pay) + '입니다 (취득세 ' + won(r.tax) + ', 감면 ' + won(r.reduction) + ').';
    var sub = '과세표준 ' + won(r.base) + (r.usedStd ? '(시가표준액이 더 커서 시가표준액 적용)' : '') +
      ' × 세율 ' + (r.permille / 10) + '% = ' + won(r.tax) + '.';
    if (r.reductionName) sub += ' 적용 감면: ' + r.reductionName + '.';
    if (r.notes.length) sub += ' ' + r.notes.join(' ');
    $('resSub').textContent = sub;

    var rows = [
      ['차종', r.label],
      ['과세표준', won(r.base)],
      ['세율', (r.permille / 10) + '%'],
      ['취득세 (감면 전)', won(r.tax)],
      ['감면액', r.reduction > 0 ? '-' + won(r.reduction) : '0원'],
      ['납부할 취득세', won(r.pay)],
      ['지방교육세·농어촌특별세', '붙이지 않음(자동차 취득세)']
    ];
    $('resTable').innerHTML = rows.map(function (x) {
      return '<tr><th scope="row">' + x[0] + '</th><td>' + x[1] + '</td></tr>';
    }).join('');
    $('calcResult').classList.add('show');
  }

  function reset() {
    ['price', 'stdValue'].forEach(function (id) { $(id).value = ''; });
    $('buyKind').value = 'new';
    $('ctype').value = 'gen';
    $('period').value = '2026';
    $('evScenario').value = 'amend';
    $('children').value = '0';
    toggleFields();
    showError('');
    $('calcResult').classList.remove('show');
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['buyKind', 'ctype', 'period'].forEach(function (id) { $(id).addEventListener('change', toggleFields); });
    $('calcBtn').addEventListener('click', run);
    $('resetBtn').addEventListener('click', reset);
    ['price', 'stdValue'].forEach(function (id) {
      $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { run(); } });
    });
    toggleFields();
  });
})(typeof window !== 'undefined' ? window : this);
