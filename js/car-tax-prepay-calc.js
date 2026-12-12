/* 자동차세 연납 할인 계산기 — 브라우저 안에서만 계산(서버 전송 없음)
   근거 (2026-12-12 확인)
   - 세율: 지방세법 제127조 제1항 제1호, 비영업용 승용 cc당 1,000cc 이하 80원, 1,600cc 이하 140원, 초과 200원
   - 배기량 없는 승용(전기·수소): 같은 항 제3호, 비영업용 연 100,000원, 차령 경감 없음
   - 차령 경감: 같은 항 제2호, 기분세액 = A/2 - A/2 x 5% x (n-2), n>12 이면 12
   - 차령: 지방세법 시행령 제122조 제2항. 기산일 1~6월은 과세연도-기산연도+1,
     7~12월은 1기분 과세연도-기산연도, 2기분 +1
   - 지방교육세: 자동차세의 30% (지방세법 제151조 제1항 제7호)
   - 연납 공제: 지방세법 제128조 제3항, 시행령 제125조 제6항 이자율 5%
     1월: 연세액 x (2/1~12/31 일수 / 그해 일수) x 5%, 3월: 4/1~12/31 일수 기준,
     6월: 2기분 세액 x 5%, 9월: 2기분 세액 x 92/184 x 5% */
(function (root) {
  'use strict';

  var RATE = 0.05;

  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function yearDays(y) { return isLeap(y) ? 366 : 365; }
  function floor10(v) { return Math.floor(v / 10) * 10; }

  function ccRate(cc) { return cc <= 1000 ? 80 : (cc <= 1600 ? 140 : 200); }

  function carAge(taxYear, regYear, regMonth, half) {
    var n = (regMonth >= 7 && half === 1) ? taxYear - regYear : taxYear - regYear + 1;
    return Math.max(n, 0);
  }

  function halfTax(A, n) {
    var k = Math.min(n, 12);
    var cut = k >= 3 ? (A / 2) * 0.05 * (k - 2) : 0;
    return { tax: A / 2 - cut, cutRate: k >= 3 ? 5 * (k - 2) : 0 };
  }

  /* 납부 마감: 그 달 말일, 토·일이면 다음 월요일(공휴일은 반영하지 않음) */
  function deadline(y, m) {
    var d = new Date(y, m, 0);
    var wd = d.getDay();
    if (wd === 6) d.setDate(d.getDate() + 2);
    else if (wd === 0) d.setDate(d.getDate() + 1);
    return d;
  }

  /* input: {type:'cc'|'ev', cc, regYear, regMonth(1-12), taxYear} */
  function calculate(input) {
    var y = input.taxYear;
    var res = { taxYear: y, type: input.type };
    var h1, h2;
    if (input.type === 'ev') {
      res.A = 100000;
      h1 = { tax: 50000, cutRate: 0, age: null };
      h2 = { tax: 50000, cutRate: 0, age: null };
    } else {
      res.A = input.cc * ccRate(input.cc);
      res.ccRate = ccRate(input.cc);
      var n1 = carAge(y, input.regYear, input.regMonth, 1);
      var n2 = carAge(y, input.regYear, input.regMonth, 2);
      h1 = halfTax(res.A, n1); h1.age = n1;
      h2 = halfTax(res.A, n2); h2.age = n2;
    }
    res.h1 = h1; res.h2 = h2;
    res.tax = h1.tax + h2.tax;
    res.edu = res.tax * 0.3;
    res.total = res.tax + res.edu;

    var D = yearDays(y);
    var febToDec = D - 31;
    var aprToDec = D - (31 + (isLeap(y) ? 29 : 28) + 31);
    var plans = [
      { month: 1, label: '1월', base: '연세액', days: febToDec + '/' + D, cut: res.tax * febToDec / D * RATE },
      { month: 3, label: '3월', base: '연세액', days: aprToDec + '/' + D, cut: res.tax * aprToDec / D * RATE },
      { month: 6, label: '6월', base: '2기분 세액', days: '184/184', cut: h2.tax * RATE },
      { month: 9, label: '9월', base: '2기분 세액', days: '92/184', cut: h2.tax * 92 / 184 * RATE }
    ];
    plans.forEach(function (p) {
      p.save = floor10(p.cut * 1.3);
      p.start = new Date(y, p.month - 1, 16);
      p.end = deadline(y, p.month);
      p.pct = res.total > 0 ? (p.cut * 1.3) / res.total * 100 : 0;
    });
    res.plans = plans;
    return res;
  }

  root.CarTaxPrepay = { calculate: calculate, carAge: carAge, ccRate: ccRate };

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function won(v) { return floor10(v).toLocaleString('ko-KR') + '원'; }
  function md(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  function showError(msg) {
    var e = $('calcError');
    e.textContent = msg;
    e.style.display = msg ? 'block' : 'none';
    if (msg) $('calcResult').classList.remove('show');
  }

  function toggleType() {
    var ev = $('ctype').value === 'ev';
    $('ccField').style.display = ev ? 'none' : '';
    $('regField').style.display = ev ? 'none' : '';
  }

  function run() {
    var type = $('ctype').value;
    var taxYear = parseInt($('taxYear').value, 10);
    var input = { type: type, taxYear: taxYear };
    if (type === 'cc') {
      var cc = parseInt($('cc').value, 10);
      var ry = parseInt($('regYear').value, 10);
      var rm = parseInt($('regMonth').value, 10);
      if (!(cc >= 50 && cc <= 10000)) return showError('배기량을 cc 단위 숫자로 넣어 주세요. 예: 1598, 1999');
      if (!(ry >= 1980 && ry <= taxYear)) return showError('최초 등록 연도는 과세 연도보다 늦을 수 없습니다.');
      input.cc = cc; input.regYear = ry; input.regMonth = rm;
    }
    showError('');
    var r = calculate(input);

    var jan = r.plans[0];
    $('resMain').textContent = r.taxYear + '년 1월에 연납하면 약 ' + won(jan.save) + ' 덜 냅니다 (연간 고지액 ' + won(r.total) + ' 기준, 약 ' + jan.pct.toFixed(2) + '%).';
    var sub;
    if (r.type === 'ev') {
      sub = '전기·수소 승용차는 배기량과 차령에 관계없이 자동차세 100,000원에 지방교육세 30,000원이 붙습니다. 연세액이 10만 원 이하라 보통 6월에 1년 치가 한 번에 고지됩니다.';
    } else {
      sub = '배기량 ' + input.cc.toLocaleString('ko-KR') + 'cc × cc당 ' + r.ccRate + '원 = 기본 연세액 ' + won(r.A) + '. ' +
        '차령은 6월분 ' + r.h1.age + '년(경감 ' + r.h1.cutRate + '%), 12월분 ' + r.h2.age + '년(경감 ' + r.h2.cutRate + '%)으로 계산했습니다.';
    }
    $('resSub').textContent = sub;

    var rows = [
      ['6월분(1기) 자동차세', won(r.h1.tax)],
      ['12월분(2기) 자동차세', won(r.h2.tax)],
      ['지방교육세 (자동차세의 30%)', won(r.edu)],
      ['연납 안 할 때 1년 합계', won(r.total)]
    ];
    $('resTable').innerHTML = rows.map(function (x) { return '<tr><th scope="row">' + x[0] + '</th><td>' + x[1] + '</td></tr>'; }).join('');

    $('planBody').innerHTML = r.plans.map(function (p) {
      return '<tr><td>' + p.label + '</td><td>' + md(p.start) + '~' + md(p.end) + '(' + WD[p.end.getDay()] + ')</td>' +
        '<td>' + p.base + ' × ' + p.days + ' × 5%</td><td><strong>' + won(p.save) + '</strong></td><td>' + won(r.total - p.save) + '</td></tr>';
    }).join('');

    $('calcResult').classList.add('show');
  }

  function reset() {
    ['cc', 'regYear'].forEach(function (id) { $(id).value = ''; });
    $('ctype').value = 'cc';
    toggleType();
    showError('');
    $('calcResult').classList.remove('show');
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('ctype').addEventListener('change', toggleType);
    $('calcBtn').addEventListener('click', run);
    $('resetBtn').addEventListener('click', reset);
    ['cc', 'regYear'].forEach(function (id) {
      $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { run(); } });
    });
    toggleType();
  });
})(typeof window !== 'undefined' ? window : this);
