/* 운전면허 갱신 기간 계산기 — 브라우저 안에서만 계산(서버 전송 없음) */
(function (root) {
  'use strict';

  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }

  // 같은 날짜로 n개월 이동, 해당 월에 그 날짜가 없으면 그 달의 마지막 날
  function addMonths(y, m, d, n) {
    var total = y * 12 + m + n;
    var ny = Math.floor(total / 12);
    var nm = total - ny * 12;
    var nd = Math.min(d, daysInMonth(ny, nm));
    return new Date(ny, nm, nd);
  }

  function addYears(date, n) {
    var y = date.getFullYear() + n;
    var m = date.getMonth();
    return new Date(y, m, Math.min(date.getDate(), daysInMonth(y, m)));
  }

  function utc(date) { return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()); }
  function diffDays(a, b) { return Math.round((utc(a) - utc(b)) / 86400000); }

  function fmt(date) {
    return date.getFullYear() + '.' + (date.getMonth() + 1) + '.' + date.getDate();
  }

  // input: {birthY, birthM(1-12), birthD, cls('1'|'2'), lastYear, target, today(Date)}
  function calculate(input) {
    var bm = input.birthM - 1;
    var bday = new Date(input.target, bm, Math.min(input.birthD, daysInMonth(input.target, bm)));
    var newStart = addMonths(input.target, bm, input.birthD, -6);
    var newEnd = addMonths(input.target, bm, input.birthD, 6);
    var legacyApplies = input.lastYear <= 2025;
    var legacyStart = new Date(input.target, 0, 1);
    var legacyEnd = new Date(input.target, 11, 31);

    var start = newStart, end = newEnd;
    if (legacyApplies) {
      if (legacyStart < start) start = legacyStart;
      if (legacyEnd > end) end = legacyEnd;
    }

    var ageAtTarget = input.target - input.birthY;
    var aptitude = input.cls === '1' || ageAtTarget >= 70;
    var fine = aptitude ? 30000 : 20000;

    var today = input.today;
    var status, daysLeft = null, daysOver = null;
    if (today < start) { status = 'before'; daysLeft = diffDays(start, today); }
    else if (today <= end) { status = 'in'; daysLeft = diffDays(end, today); }
    else { status = 'after'; daysOver = diffDays(today, end); }

    var cancelDate = aptitude ? addYears(end, 1) : null;

    return {
      bday: bday, newStart: newStart, newEnd: newEnd,
      legacyApplies: legacyApplies, legacyStart: legacyStart, legacyEnd: legacyEnd,
      start: start, end: end, ageAtTarget: ageAtTarget, aptitude: aptitude, fine: fine,
      status: status, daysLeft: daysLeft, daysOver: daysOver, cancelDate: cancelDate,
      cancelPassed: cancelDate ? today > cancelDate : false
    };
  }

  var api = { calculate: calculate, addMonths: addMonths, fmt: fmt, diffDays: diffDays };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  root.LicenseRenewalCalc = api;

  // ---------- DOM ----------
  if (typeof document === 'undefined') { return; }

  function $(id) { return document.getElementById(id); }
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }

  function showError(msg) {
    var e = $('calcError');
    e.textContent = msg;
    e.style.display = msg ? 'block' : 'none';
    if (msg) { $('calcResult').classList.remove('show'); }
  }

  function row(th, td) { return '<tr><th scope="row">' + th + '</th><td>' + td + '</td></tr>'; }

  function run() {
    showError('');
    var birth = $('birth').value;
    var lastYear = parseInt($('lastYear').value, 10);
    var target = parseInt($('target').value, 10);
    var cls = $('cls').value;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) { showError('생년월일을 입력해 주세요.'); return; }
    if (!(lastYear >= 1960 && lastYear <= 2026)) { showError('면허증을 받은(최근 갱신한) 연도를 1960~2026 사이로 입력해 주세요.'); return; }
    if (!(target >= 2026 && target <= 2045)) { showError('갱신 대상 연도를 2026~2045 사이로 입력해 주세요. 생일 기준 제도는 2026년부터 적용된다.'); return; }
    if (target < lastYear) { showError('갱신 대상 연도는 면허증을 받은 연도보다 빠를 수 없다.'); return; }

    var p = birth.split('-').map(Number);
    var probe = new Date(p[0], p[1] - 1, p[2]);
    if (probe.getMonth() !== p[1] - 1) { showError('올바른 생년월일이 아니다.'); return; }
    if (target - p[0] < 17) { showError('생년월일과 갱신 대상 연도가 맞지 않는다.'); return; }

    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var r = calculate({ birthY: p[0], birthM: p[1], birthD: p[2], cls: cls, lastYear: lastYear, target: target, today: today });

    var st = $('resStatus');
    st.className = 'calc-status st-' + r.status;
    var main = $('resMain'), sub = $('resSub');

    if (r.status === 'before') {
      st.textContent = '아직 갱신 기간 전';
      main.textContent = fmt(r.start) + '부터 갱신할 수 있다 (D-' + r.daysLeft + ')';
      sub.textContent = '마지막 날은 ' + fmt(r.end) + '이다.';
    } else if (r.status === 'in') {
      st.textContent = '지금 갱신 기간 중';
      main.textContent = '마지막 날 ' + fmt(r.end) + ' — ' + (r.daysLeft === 0 ? '오늘이 마지막 날' : r.daysLeft + '일 남음');
      sub.textContent = '시작일 ' + fmt(r.start) + '부터 열려 있다.';
    } else {
      st.textContent = '갱신 기간이 지남';
      main.textContent = fmt(r.end) + ' 마감 후 ' + r.daysOver + '일이 지났다';
      sub.textContent = '과태료 대상이며, 가능한 한 빨리 갱신(적성검사)을 받아야 한다.';
    }

    var rows = '';
    rows += row('생일 기준 기간', fmt(r.newStart) + ' ~ ' + fmt(r.newEnd) + ' (' + r.bday.getFullYear() + '년 생일 ' + fmt(r.bday) + ' 전후 6개월)');
    rows += row('종전 기간(경과조치)', r.legacyApplies ? fmt(r.legacyStart) + ' ~ ' + fmt(r.legacyEnd) + ' 인정 (2025년 이전 발급, 첫 갱신)' : '해당 없음 (2026년 이후 받은 면허증)');
    rows += row('적용되는 기간', '<strong>' + fmt(r.start) + ' ~ ' + fmt(r.end) + '</strong>');
    rows += row('갱신 유형', r.aptitude ? '적성검사 대상 (' + (cls === '1' ? '1종' : '갱신기간 중 만 ' + r.ageAtTarget + '세 2종') + ')' : '갱신만 하는 2종 (70세 미만)');
    rows += row('기한을 넘기면 과태료', won(r.fine));
    rows += row('면허 취소 가능 시점', r.aptitude ? fmt(r.cancelDate) + ' 이후 (만료일로부터 1년)' : '없음 (과태료만 부과)');
    $('resTable').innerHTML = rows;

    var note = '<p class="info-box-title">확인할 점</p><ul>';
    if (r.legacyApplies) { note += '<li>종전 기간이 적용되면 생일이 상반기여도 12월 31일까지, 하반기면 생일 후 6개월까지 신청할 수 있다.</li>'; }
    if (r.status === 'after' && r.aptitude) {
      note += r.cancelPassed
        ? '<li>만료일로부터 1년이 지난 것으로 계산된다. 면허가 취소됐을 수 있으니 도로교통공단에서 면허 상태를 먼저 확인해야 한다.</li>'
        : '<li>' + fmt(r.cancelDate) + ' 이후에도 적성검사를 받지 않으면 면허가 취소될 수 있다.</li>';
    }
    if (r.status !== 'after' && r.daysLeft !== null && r.daysLeft <= 30) { note += '<li>연말에는 시험장 대기가 길어질 수 있으니 방문 전 처리 시간과 신체검사 가능 여부를 확인하자.</li>'; }
    note += '<li>참고용 계산이다. 최종 기한은 면허증 뒷면과 안전운전 통합민원에서 확인해야 한다.</li></ul>';
    $('resNote').innerHTML = note;

    $('calcResult').classList.add('show');
  }

  function reset() {
    ['birth', 'lastYear', 'target'].forEach(function (id) { $(id).value = ''; });
    $('cls').value = '1';
    showError('');
    $('calcResult').classList.remove('show');
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('calcBtn').addEventListener('click', run);
    $('resetBtn').addEventListener('click', reset);
    ['birth', 'lastYear', 'target'].forEach(function (id) {
      $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { run(); } });
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
