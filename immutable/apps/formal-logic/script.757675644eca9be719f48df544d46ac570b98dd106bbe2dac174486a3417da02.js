'use strict';
(() => {
  const rules = {
    mp: {
      name: '肯定前件',
      premise: 'P',
      conclusion: 'Q',
      example: '如果下雨，地面就湿；下雨了；所以地面湿了。',
      second: (p) => p,
      result: (p, q) => q,
      explanation: '两个前提 P → Q 和 P 同时为真时，Q 必然为真。',
    },
    ac: {
      name: '肯定后件',
      premise: 'Q',
      conclusion: 'P',
      example: '如果下雨，地面就湿；地面湿了；所以一定下雨了。',
      second: (p, q) => q,
      result: (p) => p,
      explanation: '第三行是反例。晴天洒水，地面湿了，却没有下雨。',
    },
    mt: {
      name: '否定后件',
      premise: '¬Q',
      conclusion: '¬P',
      example: '如果下雨，地面就湿；地面不湿；所以没有下雨。',
      second: (p, q) => !q,
      result: (p) => !p,
      explanation: '只有第四行的两个前提都为真。地面是干的，按第一个前提可知没有下雨。',
    },
    da: {
      name: '否定前件',
      premise: '¬P',
      conclusion: '¬Q',
      example: '如果下雨，地面就湿；没有下雨；所以地面一定不湿。',
      second: (p) => !p,
      result: (p, q) => !q,
      explanation: '第三行是反例。即使没下雨，洒水也能打湿地面。',
    },
  };
  const assignments = [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ];
  const tabs = [...document.querySelectorAll('[data-rule]')];
  const word = (value) => (value ? '真' : '假');

  function selectRule(key, focus = false) {
    const rule = rules[key];
    tabs.forEach((tab) => {
      const selected = tab.dataset.rule === key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus();
    });
    document.getElementById('rule-panel').setAttribute('aria-labelledby', `rule-${key}`);
    document.getElementById('rule-name').textContent = rule.name;
    document.getElementById('premise-two').textContent = rule.premise;
    document.getElementById('proof-conclusion').textContent = rule.conclusion;
    document
      .getElementById('premise-heading')
      .replaceChildren('前提 2', document.createElement('br'), rule.premise);
    document
      .getElementById('conclusion-heading')
      .replaceChildren('结论', document.createElement('br'), rule.conclusion);
    document.getElementById('rule-example').textContent = rule.example;
    const status = document.getElementById('validity');
    const valid = !assignments.some(([p, q]) => (!p || q) && rule.second(p, q) && !rule.result(p, q));
    status.textContent = valid ? '有效 · 无反例' : '无效 · 存在反例';
    status.classList.toggle('invalid', !valid);
    const body = document.getElementById('truth-body');
    body.replaceChildren();
    assignments.forEach(([p, q]) => {
      const conditional = !p || q;
      const second = rule.second(p, q);
      const conclusion = rule.result(p, q);
      const premisesTrue = conditional && second;
      const counterexample = premisesTrue && !conclusion;
      const row = document.createElement('tr');
      row.classList.toggle('premises-true', premisesTrue);
      row.classList.toggle('counterexample', counterexample);
      const check = counterexample ? '找到反例' : premisesTrue ? '结论为真' : '前提未全真';
      [word(p), word(q), word(conditional), word(second), word(conclusion), check].forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      });
      body.append(row);
    });
    document.getElementById('counter-explanation').textContent = rule.explanation;
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectRule(tab.dataset.rule));
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        selectRule(tabs[next].dataset.rule, true);
      }
    });
  });
  selectRule('ac');
})();
